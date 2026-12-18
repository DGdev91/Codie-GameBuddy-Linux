import { desktopCapturer, screen } from 'electron';
import { activeWindow, openWindows } from 'get-windows';
import { createCaptureService } from './capture-service.mjs';

const toWindow = w => (w ? { id: w.id, pid: w.owner?.processId, path: w.owner?.path ?? '', owner: w.owner?.name ?? '', title: w.title ?? '',
  bounds: w.bounds, contentBounds: w.contentBounds } : null);

const service = createCaptureService({
  getSources: options => desktopCapturer.getSources(options),
  foreground: async () => toWindow(await activeWindow()),
  listWindows: async () => (await openWindows()).map(toWindow),
  getDisplays: () => screen.getAllDisplays().map(d => ({ id: d.id,
    bounds: process.platform === 'win32' ? screen.dipToScreenRect(null, d.bounds) : d.bounds })),
});

export const { foreground, listWindows, listWindowSources, sampleHash, captureJpeg } = service;
