import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const sameTarget = (window, target) => Boolean(window && target
  && window.title === target.title
  && (!target.path || window.path?.toLowerCase() === target.path.toLowerCase()));

// Handles are only kept for the short preview/confirmation exchange. Saved
// bindings use a title and path, and ambiguous bindings pause after a restart.
export function createWindowPicker({ capture, games = () => [], now = Date.now }) {
  const previews = new Map();
  const failure = code => ({ error: code, code });
  async function preview(id) {
    previews.clear();
    const windows = await capture.listWindowSources();
    const window = windows.find(w => w.id === id);
    if (!window || !window.title.trim()) return failure('missing');
    const jpeg = await capture.captureJpeg(window.id);
    if (!jpeg) return failure('capture');
    const token = randomUUID();
    previews.set(token, { window, at: now() });
    return { token, title: window.title, image: `data:image/jpeg;base64,${jpeg.toString('base64')}` };
  }
  return {
    list: () => capture.listWindowSources(),
    preview,
    async current() {
      const window = await capture.foreground();
      return window ? preview(window.id) : failure('missing');
    },
    async select(token, name) {
      const saved = previews.get(token);
      previews.delete(token);
      if (!saved || now() - saved.at > 120_000) return failure('expired');
      const { window } = saved;
      const windows = await capture.listWindowSources();
      const current = windows.find(w => w.id === window.id);
      if (!current || current.pid !== window.pid || current.path !== window.path || current.title !== window.title) return failure('missing');
      const windowTarget = { title: window.title, ...(window.path ? { path: window.path } : {}) };
      if (windows.filter(w => sameTarget(w, windowTarget)).length !== 1) return failure('ambiguous');
      const label = typeof name === 'string' ? name.trim() : '';
      if (!label || label.length > 80) return failure('name');
      const process = path.win32.basename(window.path);
      return { game: { name: label, ...(/^[^\\/:*?"<>|]+\.exe$/i.test(process) ? { process } : {}), windowTarget } };
    },
    async foreground() {
      const window = await capture.foreground();
      if (!window || !games().some(g => sameTarget(window, g.windowTarget))) return window;
      // Count identical titles as well: never guess between two matching windows.
      return { ...window, matchingWindows: await capture.listWindows() };
    },
  };
}
