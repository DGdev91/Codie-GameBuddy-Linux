import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, ipcMain } from 'electron';

// The settings window (spec §4.3) and the IPC it uses.

const HERE = path.dirname(fileURLToPath(import.meta.url));
let win = null;
let closeAllowed = false;
let closePending = false;
let quitting = false;
function prepareClose(event) {
  if (!win || closeAllowed || !win.webContents.getURL() || win.webContents.isCrashed()) return;
  event.preventDefault();
  if (closePending) return;
  closePending = true;
  win.webContents.send('settings:before-close');
}
app.on('before-quit', event => { quitting = true; prepareClose(event); });

// Host calls answer { error, code } instead of rejecting into the renderer.
const hostCall = fn => async (event, ...args) => {
  try {
    return await fn(...args);
  } catch (e) {
    return { error: e?.message ?? String(e), code: e?.code ?? '' };
  }
};

export function registerSettingsIpc({ getView, save, listGames, windowPicker, gameGuides, host }) {
  ipcMain.on('settings:close-ready', (event, allow) => {
    if (!closePending || event.sender !== win?.webContents) return;
    closePending = false;
    if (!allow) { quitting = false; return; }
    closeAllowed = true;
    if (quitting) app.quit();
    else win.close();
  });
  ipcMain.handle('settings:get', () => getView());
  ipcMain.handle('settings:save', (event, raw) => save(raw));
  ipcMain.handle('games:list', () => listGames());
  ipcMain.handle('windows:list', hostCall(() => windowPicker.list()));
  ipcMain.handle('windows:preview', hostCall(id => windowPicker.preview(id)));
  ipcMain.handle('windows:select', hostCall((token, name) => windowPicker.select(token, name)));
  ipcMain.handle('windows:current', hostCall(async () => {
    const result = await windowPicker.current();
    if (win && !win.isDestroyed()) openSettingsWindow();
    return result;
  }));
  ipcMain.handle('games:guides', (event, games) => gameGuides(games));
  ipcMain.handle('devices:list', hostCall(() => host.devices()));
  ipcMain.handle('pair:begin', hostCall(id => host.pairBegin(id)));
  ipcMain.handle('pair:confirm', hostCall((id, code) => host.pairConfirm(id, code)));
  ipcMain.handle('pair:cancel', hostCall(id => host.pairCancel(id)));
}

export function openSettingsWindow() {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    return win;
  }
  closeAllowed = false;
  closePending = false;
  win = new BrowserWindow({
    width: 560,
    height: 760,
    title: 'Codie Game Buddy',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(HERE, '..', 'preload', 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  win.on('close', prepareClose);
  win.on('closed', () => { win = null; });
  win.loadFile(path.join(HERE, '..', 'renderer', 'settings.html'));
  return win;
}

export function pushView(view) {
  win?.webContents.send('view', view);
}

// Settings changed outside the window (a tray toggle): only those keys.
export function pushSettings(settings) {
  win?.webContents.send('settings', settings);
}
