import { desktopCapturer, screen } from 'electron';
import { activeWindow, openWindows } from 'get-windows';
import { createCaptureService } from './capture-service.mjs';
import { HASH_HEIGHT, HASH_WIDTH, dHash } from './dhash.mjs';

// Linux (KDE Wayland): windows from KWin, frames from the ScreenCast portal.
const linux = process.platform === 'linux' ? await import('./linux.mjs') : null;

const toWindow = w => (w ? { id: w.id, pid: w.owner?.processId, path: w.owner?.path ?? '', owner: w.owner?.name ?? '', title: w.title ?? '',
  bounds: w.bounds, contentBounds: w.contentBounds } : null);

const service = createCaptureService({
  getSources: options => desktopCapturer.getSources(options),
  foreground: async () => toWindow(await activeWindow()),
  listWindows: async () => (await openWindows()).map(toWindow),
  getDisplays: () => screen.getAllDisplays().map(d => ({ id: d.id,
    bounds: process.platform === 'win32' ? screen.dipToScreenRect(null, d.bounds) : d.bounds })),
});

// On Linux every frame is the portal's (the picked screen), whatever the window.
const MAX_IMAGE_BYTES = 1 << 20; // codie-host refuses larger images
const QUALITIES = [80, 65, 50, 35];
const linuxCapture = linux && {
  foreground: linux.activeWindow,
  listWindows: linux.openWindows,
  // No per-window thumbnails here: the picker lists titles only.
  listWindowSources: async () => (await linux.openWindows()).filter(w => w.title.trim()).map(w => ({ ...w, thumbnail: '' })),
  async sampleHash() {
    const img = await linux.thumbnail({ width: 64, height: 36 });
    return img ? dHash(img.resize({ width: HASH_WIDTH, height: HASH_HEIGHT }).toBitmap()) : null;
  },
  async captureJpeg(windowId, maxBytes = MAX_IMAGE_BYTES) {
    const img = await linux.thumbnail({ width: 1280, height: 1280 });
    if (!img) return null;
    for (const quality of QUALITIES) {
      const jpeg = img.toJPEG(quality);
      if (jpeg.length <= maxBytes) return jpeg;
    }
    return null;
  },
};

export const { foreground, listWindows, listWindowSources, sampleHash, captureJpeg } = linuxCapture ?? service;
