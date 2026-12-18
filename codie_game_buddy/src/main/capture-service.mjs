import { HASH_HEIGHT, HASH_WIDTH, dHash } from './dhash.mjs';

const MAX_IMAGE_BYTES = 1 << 20;
const QUALITIES = [80, 65, 50, 35];
const SAMPLE_SIZE = { width: 64, height: 36 };
const SEND_SIZE = { width: 1280, height: 1280 };

const validRect = r => r && [r.x, r.y, r.width, r.height].every(Number.isFinite) && r.width > 0 && r.height > 0;
const sameRect = (a, b) => validRect(a) && validRect(b) && ['x', 'y', 'width', 'height'].every(k => a[k] === b[k]);
const contains = (outer, inner) => inner.x >= outer.x && inner.y >= outer.y
  && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;

// Ignore window borders/title bars when detecting an empty GPU surface. Keep
// dark scenes with even a few visible details; a black loading frame can retry.
export function isBlankFrame(image) {
  if (!image || image.isEmpty()) return true;
  const small = image.resize({ width: 64, height: 36 });
  const { width, height } = small.getSize();
  const pixels = small.toBitmap();
  for (let y = Math.floor(height * 0.15); y < Math.ceil(height * 0.9); y++) {
    for (let x = Math.floor(width * 0.1); x < Math.ceil(width * 0.9); x++) {
      const at = (y * width + x) * 4;
      if (pixels[at] > 8 || pixels[at + 1] > 8 || pixels[at + 2] > 8) return false;
    }
  }
  return true;
}

function fit(image, size) {
  const actual = image.getSize();
  const scale = Math.min(1, size.width / actual.width, size.height / actual.height);
  return scale < 1 ? image.resize({ width: Math.max(1, Math.round(actual.width * scale)), height: Math.max(1, Math.round(actual.height * scale)) }) : image;
}

function jpegWithin(image, maxBytes) {
  if (!Number.isFinite(maxBytes) || maxBytes <= 0) return null;
  let img = image;
  for (;;) {
    for (const quality of QUALITIES) {
      const jpeg = img.toJPEG(quality);
      if (jpeg.length <= maxBytes) return jpeg;
    }
    const { width, height } = img.getSize();
    if (Math.max(width, height) <= 160) return null;
    img = img.resize({ width: Math.max(1, Math.floor(width * 0.75)), height: Math.max(1, Math.floor(height * 0.75)) });
  }
}

// getDisplays supplies physical pixel rectangles on Windows, matching
// get-windows contentBounds. Never infer a monitor from source array order.
export function createCaptureService({ getSources, foreground, listWindows, getDisplays, ownPid = process.pid }) {
  async function sources(options) {
    try { return await getSources(options); } catch { return []; }
  }

  async function desktopRegion(windowId, size) {
    const before = await foreground();
    const rect = before?.contentBounds;
    if (before?.id !== windowId || before.pid === ownPid || !validRect(rect)) return null;
    const display = getDisplays().find(d => validRect(d.bounds) && contains(d.bounds, rect));
    // A partly off-screen/spanning window cannot be reconstructed safely from
    // one monitor. Let the user move it instead of capturing other regions.
    if (!display) return null;
    const screens = await sources({ types: ['screen'], thumbnailSize: { width: display.bounds.width, height: display.bounds.height } });
    const after = await foreground();
    if (!after || after.id !== before.id || after.pid !== before.pid || after.path !== before.path
      || after.title !== before.title || !sameRect(after.contentBounds, rect)
      || !getDisplays().some(d => d.id === display.id && sameRect(d.bounds, display.bounds))) return null;
    const image = screens.find(s => String(s.display_id) === String(display.id))?.thumbnail;
    if (!image || image.isEmpty()) return null;
    const actual = image.getSize();
    const sx = actual.width / display.bounds.width;
    const sy = actual.height / display.bounds.height;
    // Round inwards, so no pixel outside the client rectangle is included.
    const x = Math.ceil((rect.x - display.bounds.x) * sx);
    const y = Math.ceil((rect.y - display.bounds.y) * sy);
    const right = Math.floor((rect.x + rect.width - display.bounds.x) * sx);
    const bottom = Math.floor((rect.y + rect.height - display.bounds.y) * sy);
    if (right <= x || bottom <= y) return null;
    const cropped = image.crop({ x, y, width: right - x, height: bottom - y });
    return isBlankFrame(cropped) ? null : fit(cropped, size);
  }

  async function frame(windowId, size) {
    const windows = await sources({ types: ['window'], thumbnailSize: size });
    const image = windows.find(s => s.id.startsWith(`window:${windowId}:`))?.thumbnail;
    if (!isBlankFrame(image)) return fit(image, size);
    return desktopRegion(windowId, size);
  }

  return {
    foreground,
    listWindows,
    async listWindowSources() {
      const [capturable, windows] = await Promise.all([
        sources({ types: ['window'], thumbnailSize: { width: 320, height: 180 } }), listWindows(),
      ]);
      const byId = new Map(windows.filter(w => w.pid !== ownPid).map(w => [w.id, { ...w, thumbnail: '' }]));
      for (const source of capturable) {
        if (source.id.endsWith(':1')) continue;
        const id = Number(source.id.split(':')[1]);
        const window = windows.find(w => w.id === id);
        if (window?.pid === ownPid) continue;
        byId.set(id, { id, pid: window?.pid, path: window?.path ?? '', title: window?.title || source.name,
          thumbnail: isBlankFrame(source.thumbnail) ? '' : source.thumbnail.toDataURL() });
      }
      return [...byId.values()].filter(w => Number.isSafeInteger(w.id) && w.title?.trim());
    },
    async sampleHash(windowId) {
      const img = await frame(windowId, SAMPLE_SIZE);
      return img ? dHash(img.resize({ width: HASH_WIDTH, height: HASH_HEIGHT }).toBitmap()) : null;
    },
    async captureJpeg(windowId, maxBytes = MAX_IMAGE_BYTES) {
      const img = await frame(windowId, SEND_SIZE);
      return img ? jpegWithin(img, maxBytes) : null;
    },
  };
}
