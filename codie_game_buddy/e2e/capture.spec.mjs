import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { _electron as electron, expect, test } from '@playwright/test';

test('real display capture recovers a missing window image and crops to its client area', async ({}, testInfo) => {
  test.skip(process.platform !== 'win32', 'Windows physical client coordinates');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'game-buddy-capture-'));
  const file = path.join(home, 'demo.cjs');
  const moduleUrl = pathToFileURL(path.resolve('src/main/capture.mjs')).href;
  fs.writeFileSync(file, `const { app, BrowserWindow } = require('electron');
    app.setPath('userData', ${JSON.stringify(path.join(home, 'profile'))});
    app.whenReady().then(() => {
      const win = new BrowserWindow({ width: 720, height: 480, x: 120, y: 100, autoHideMenuBar: true });
      win.loadURL('data:text/html,' + encodeURIComponent('<title>Game Buddy Fallback Test</title><body style="margin:0;background:rgb(20,120,60)"></body>'));
    });`);
  const worker = path.join(home, 'worker.cjs');
  fs.writeFileSync(worker, `const { app, BrowserWindow } = require('electron');
    app.setPath('userData', ${JSON.stringify(path.join(home, 'worker-profile'))});
    globalThis.captureTestReady = import(${JSON.stringify(moduleUrl)});
    app.whenReady().then(() => { new BrowserWindow({ show: false }).loadURL('about:blank'); });`);
  const demo = await electron.launch({ args: [file] });
  let app;
  try {
    await (await demo.firstWindow()).waitForLoadState();
    app = await electron.launch({ args: [worker] });
    await demo.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].focus(); });
    const result = await app.evaluate(async ({ desktopCapturer, nativeImage }) => {
      const capture = await globalThis.captureTestReady;
      const win = (await capture.listWindows()).find(w => w.title === 'Game Buddy Fallback Test');
      if (!win || (await capture.foreground())?.id !== win.id) return { inactive: true };
      const original = desktopCapturer.getSources;
      desktopCapturer.getSources = options => options.types[0] === 'window' ? Promise.resolve([]) : original.call(desktopCapturer, options);
      try {
        const bytes = win && await capture.captureJpeg(win.id);
        if ((await capture.foreground())?.id !== win.id) return { inactive: true };
        if (!bytes) return { title: win?.title, missing: true };
        const image = nativeImage.createFromBuffer(bytes);
        const size = image.getSize();
        const pixels = image.toBitmap();
        const at = (Math.floor(size.height / 2) * size.width + Math.floor(size.width / 2)) * 4;
        return { title: win.title, size, expected: win.contentBounds, pixel: [...pixels.subarray(at, at + 3)], hash: String(await capture.sampleHash(win.id)), png: image.toPNG().toString('base64') };
      } finally { desktopCapturer.getSources = original; }
    });
    test.skip(result.inactive, 'The test window must stay in the foreground during real desktop capture.');
    if (result.png) fs.writeFileSync(testInfo.outputPath('fallback.png'), Buffer.from(result.png, 'base64'));
    delete result.png;
    expect(result.title).toBe('Game Buddy Fallback Test');
    expect(result.missing).not.toBe(true);
    const scale = Math.min(1, 1280 / result.expected.width, 1280 / result.expected.height);
    expect(result.size).toEqual({ width: Math.round(result.expected.width * scale), height: Math.round(result.expected.height * scale) });
    // NativeImage is BGRA; the desktop border/title bar must be absent.
    expect(result.pixel[0]).toBeGreaterThan(45);
    expect(result.pixel[0]).toBeLessThan(75);
    expect(result.pixel[1]).toBeGreaterThan(105);
    expect(result.pixel[1]).toBeLessThan(135);
    expect(result.pixel[2]).toBeLessThan(35);
    expect(result.hash).toMatch(/^\d+$/);
  } finally {
    if (app) await app.close();
    await demo.close();
    // Only this test's explicitly created temporary directory is removed.
    fs.rmSync(home, { recursive: true, force: true, maxRetries: 3 });
  }
});
