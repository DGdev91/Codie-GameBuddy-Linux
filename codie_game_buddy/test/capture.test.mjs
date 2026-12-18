import assert from 'node:assert/strict';
import test from 'node:test';
import { createCaptureService, isBlankFrame } from '../src/main/capture-service.mjs';

function image(width = 800, height = 600, { color = 90, crops = [], jpegSize = () => 100, pixel } = {}) {
  return {
    isEmpty: () => !width || !height,
    getSize: () => ({ width, height }),
    resize: size => image(size.width, size.height, { color, crops, jpegSize, pixel }),
    crop: rect => { crops.push(rect); return image(rect.width, rect.height, { color, crops, jpegSize, pixel }); },
    toBitmap: () => {
      const buffer = Buffer.alloc(width * height * 4, color);
      if (pixel) for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) buffer.fill(pixel(x, y), (y * width + x) * 4, (y * width + x + 1) * 4);
      return buffer;
    },
    toJPEG: quality => Buffer.alloc(jpegSize(width, height, quality), color),
    toDataURL: () => 'data:image/png;base64,preview',
  };
}

function fixture() {
  const state = {
    win: { id: 7, pid: 42, path: 'C:\\game.exe', title: 'Game', contentBounds: { x: 200, y: 100, width: 800, height: 600 } },
    windows: [], windowSources: [], screenSources: [], calls: [],
    displays: [{ id: 11, bounds: { x: 0, y: 0, width: 1920, height: 1080 } }], onScreen: () => {},
  };
  state.windows = [state.win];
  state.crops = [];
  state.screenSources = [{ id: 'screen:0:0', display_id: '11', thumbnail: image(1920, 1080, { crops: state.crops }) }];
  const service = createCaptureService({
    ownPid: 999, foreground: async () => state.win, listWindows: async () => state.windows,
    getDisplays: () => state.displays,
    getSources: async options => {
      state.calls.push(options);
      if (options.types[0] === 'screen') { state.onScreen(); return state.screenSources; }
      if (state.windowError) throw new Error('window capture failed');
      return state.windowSources;
    },
  });
  return { state, service };
}

test('black surfaces are detected despite title bars; dark details and flat colors remain usable', () => {
  assert.equal(isBlankFrame(null), true);
  assert.equal(isBlankFrame(image(0, 0)), true);
  assert.equal(isBlankFrame(image(64, 36, { color: 0 })), true);
  assert.equal(isBlankFrame(image(64, 36, { pixel: (x, y) => y < 4 ? 255 : 0 })), true);
  assert.equal(isBlankFrame(image(64, 36, { pixel: (x, y) => x === 30 && y === 20 ? 20 : 0 })), false);
  assert.equal(isBlankFrame(image()), false);
});

test('valid window images use no desktop capture, even for background previews', async () => {
  const { state, service } = fixture();
  state.win = null;
  state.windowSources = [{ id: 'window:7:0', thumbnail: image() }];
  assert.ok(await service.captureJpeg(7));
  assert.equal(typeof await service.sampleHash(7), 'bigint');
  assert.ok(state.calls.every(call => call.types[0] === 'window'));
});

test('missing, empty, black and failed window capture fall back to the foreground client region', async () => {
  for (const mode of ['missing', 'empty', 'black', 'error']) {
    const { state, service } = fixture();
    if (mode === 'empty') state.windowSources = [{ id: 'window:7:0', thumbnail: image(0, 0) }];
    if (mode === 'black') state.windowSources = [{ id: 'window:7:0', thumbnail: image(800, 600, { color: 0 }) }];
    state.windowError = mode === 'error';
    assert.ok(await service.captureJpeg(7), mode);
    assert.deepEqual(state.crops, [{ x: 200, y: 100, width: 800, height: 600 }]);
    assert.equal(typeof await service.sampleHash(7), 'bigint');
  }
});

test('fallback never captures the desktop for a background or minimized/off-screen window', async () => {
  for (const win of [null, { id: 8 }, { id: 7, pid: 999, contentBounds: { x: 200, y: 100, width: 800, height: 600 } },
    { id: 7, contentBounds: { x: -32000, y: -32000, width: 800, height: 600 } },
    { id: 7, contentBounds: { x: 100, y: 100, width: 0, height: 0 } }]) {
    const { state, service } = fixture();
    state.win = win;
    assert.equal(await service.captureJpeg(7), null);
    assert.equal(state.calls.length, 1);
  }
});

test('switches, reused handles, title changes, moves and resizing during desktop capture drop the frame', async () => {
  for (const change of [() => null, w => ({ ...w, id: 8 }), w => ({ ...w, pid: 43 }),
    w => ({ ...w, path: 'C:\\other.exe' }), w => ({ ...w, title: 'Private' }),
    w => ({ ...w, contentBounds: { ...w.contentBounds, x: 300 } }),
    w => ({ ...w, contentBounds: { ...w.contentBounds, width: 700 } })]) {
    const { state, service } = fixture();
    state.onScreen = () => { state.win = change(state.win); };
    assert.equal(await service.captureJpeg(7), null);
    assert.deepEqual(state.crops, []);
  }
});

test('monitor matching uses display_id and physical coordinates on a scaled monitor at a negative origin', async () => {
  const { state, service } = fixture();
  state.displays.push({ id: 22, bounds: { x: -2560, y: -200, width: 2560, height: 1440 } });
  state.win.contentBounds = { x: -2200, y: 0, width: 1600, height: 900 };
  // Thumbnail size need not equal the requested size (Electron contract).
  state.screenSources.push({ id: 'screen:7:0', display_id: '22', thumbnail: image(1280, 720, { crops: state.crops }) });
  assert.ok(await service.captureJpeg(7));
  assert.deepEqual(state.crops, [{ x: 180, y: 100, width: 800, height: 450 }]);
  assert.deepEqual(state.calls[1].thumbnailSize, { width: 2560, height: 1440 });
});

test('spanning windows, missing monitors, black desktops and topology changes yield no frame', async () => {
  for (const mode of ['spanning', 'missing', 'black', 'topology']) {
    const { state, service } = fixture();
    if (mode === 'spanning') state.win.contentBounds.x = 1800;
    if (mode === 'missing') state.screenSources[0].display_id = '';
    if (mode === 'black') state.screenSources[0].thumbnail = image(1920, 1080, { color: 0 });
    if (mode === 'topology') state.onScreen = () => { state.displays = []; };
    assert.equal(await service.captureJpeg(7), null, mode);
  }
});

test('listing merges native windows with sources, preserves pathless sources and excludes this app', async () => {
  const { state, service } = fixture();
  state.windows.push({ id: 8, pid: 999, title: 'Settings' });
  state.windowSources = [{ id: 'window:9:0', name: 'Pathless', thumbnail: image() },
    { id: 'window:8:1', name: 'Settings', thumbnail: image() }];
  const result = await service.listWindowSources();
  assert.deepEqual(result.map(w => [w.id, w.title, w.thumbnail]), [
    [7, 'Game', ''], [9, 'Pathless', 'data:image/png;base64,preview'],
  ]);
  state.windowError = true;
  assert.deepEqual((await service.listWindowSources()).map(w => w.id), [7]);
});

test('busy images are resized when JPEG quality alone cannot meet the upload limit', async () => {
  const { state, service } = fixture();
  state.windowSources = [{ id: 'window:7:0', thumbnail: image(1280, 720, { jpegSize: (w, h) => w * h }) }];
  const jpeg = await service.captureJpeg(7, 400_000);
  assert.ok(jpeg.length <= 400_000);
  assert.equal(await service.captureJpeg(7, 1), null);
});
