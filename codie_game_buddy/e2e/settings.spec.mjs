import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { _electron as electron, expect, test } from '@playwright/test';

// The settings window against a fresh userData and a fresh codie-agentd.

let home;

test('real Windows capture discovers and previews a separate game window', async () => {
  const demoFile = path.join(home, 'demo.cjs');
  fs.writeFileSync(demoFile, `const { app, BrowserWindow } = require('electron');
    app.setPath('userData', ${JSON.stringify(path.join(home, 'demo-profile'))});
    app.whenReady().then(() => { const win = new BrowserWindow({ width: 820, height: 540, autoHideMenuBar: true });
      win.loadURL('data:text/html,' + encodeURIComponent('<html><title>Game Buddy Capture Demo</title><body style="margin:0;background:linear-gradient(135deg,#203950,#347165);color:white;font:24px Segoe UI;padding:50px"><h1>Adventure Demo</h1><p>Window capture check</p><p>Level 3 · Forest trail</p></body></html>')); });`);
  const demo = await electron.launch({ args: [demoFile] });
  const app = await launch();
  try {
    await (await demo.firstWindow()).waitForLoadState();
    const page = await app.firstWindow();
    await page.locator('#window-choose').click();
    const card = page.locator('.window-source', { hasText: 'Game Buddy Capture Demo' });
    await expect(card).toBeVisible();
    await card.click();
    await expect(page.locator('#window-preview')).toBeVisible();
    await expect.poll(() => page.locator('#window-preview').evaluate(img => img.naturalWidth)).toBeGreaterThan(100);
    const pixel = await page.locator('#window-preview').evaluate(img => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const context = canvas.getContext('2d'); context.drawImage(img, 0, 0);
      return Array.from(context.getImageData(40, img.naturalHeight - 40, 1, 1).data);
    });
    expect(pixel[0]).toBeLessThan(100);
    expect(pixel[1]).toBeGreaterThan(pixel[0]);
    await page.locator('#window-name').fill('Adventure Demo');
    await page.locator('#window-picker').screenshot({ path: 'dist/window-picker.en.png' });
    await page.locator('#window-confirm').click();
    await expect(page.locator('#save-status')).toHaveText('Saved.');
    await expect(page.locator('#games li.game')).toContainText('Adventure Demo (Game Buddy Capture Demo)');
  } finally { await demo.close(); await closeApp(app); }
});

test('window picker previews and saves two games in one program independently', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    await app.evaluate(({ ipcMain }) => {
      const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
      const sources = [1, 2].map(id => ({ id, title: `Game ${id}`, thumbnail: image }));
      for (const channel of ['windows:list', 'windows:preview', 'windows:select']) ipcMain.removeHandler(channel);
      ipcMain.handle('windows:list', () => sources);
      ipcMain.handle('windows:preview', (_, id) => ({ token: String(id), title: `Game ${id}`, image }));
      ipcMain.handle('windows:select', (_, token, name) => ({ game: { name, process: 'browser.exe', windowTarget: { title: `Game ${token}`, path: 'C:\\browser.exe' } } }));
    });
    for (let i = 1; i <= 2; i++) {
      await page.locator('#window-choose').click();
      await expect(page.locator('.window-source')).toHaveCount(2);
      await page.locator('.window-source').nth(i - 1).click();
      await expect(page.locator('#window-preview')).toBeVisible();
      await page.locator('#window-name').fill(`My Game ${i}`);
      await page.locator('#window-confirm').click();
      await expect(page.locator('#window-picker')).not.toBeVisible();
      await expect(page.locator('#save-status')).toHaveText('Saved.');
    }
    await expect(page.locator('#games li.game')).toHaveCount(2);
    await expect(page.locator('#games li.game.off')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('#games li.game')).toHaveCount(2);
    const saved = JSON.parse(fs.readFileSync(path.join(home, 'app', 'settings.json'), 'utf8'));
    expect(saved.allowList.map(g => g.windowTarget.title)).toEqual(['Game 1', 'Game 2']);
  } finally { await closeApp(app); }
});

test('window picker reports capture failures and countdown can be cancelled', async () => {
  const app = await launch('ja-JP');
  try {
    const page = await app.firstWindow();
    await app.evaluate(({ ipcMain }) => {
      ipcMain.removeHandler('windows:list');
      ipcMain.removeHandler('windows:preview');
      ipcMain.handle('windows:list', () => [{ id: 1, title: 'Game', thumbnail: '' }]);
      ipcMain.handle('windows:preview', () => ({ error: 'capture', code: 'capture' }));
    });
    await page.locator('#window-choose').click();
    await page.locator('.window-source').click();
    await expect(page.locator('#window-status')).toContainText('キャプチャできません');
    await expect(page.locator('#window-confirm')).toBeDisabled();
    await page.locator('#window-close').click();
    await page.locator('#window-current').click();
    await expect(page.locator('#window-countdown')).toContainText('ゲームに切り替えて');
    await page.locator('#window-countdown-cancel').click();
    await expect(page.locator('#window-countdown')).toBeEmpty();
    await expect(page.locator('#window-current')).toBeEnabled();
  } finally { await closeApp(app); }
});

test('countdown captures the foreground window and requires confirmation before saving', async () => {
  const app = await launch('zh-CN');
  try {
    const page = await app.firstWindow();
    await expect(page.locator('#window-current')).toHaveText('5 秒后绑定当前窗口');
    await app.evaluate(({ ipcMain }) => {
      ipcMain.removeHandler('windows:current');
      ipcMain.handle('windows:current', () => ({ token: 'current', title: 'Foreground Game', image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=' }));
    });
    await page.locator('#window-current').press('Enter');
    await expect(page.locator('#window-picker')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#window-name')).toHaveValue('Foreground Game');
    await expect(page.locator('#window-confirm')).toHaveText('添加这个窗口');
    await expect(page.locator('#games li.game')).toHaveCount(0);
    await page.locator('#window-close').click();
  } finally { await closeApp(app); }
});

test.beforeEach(() => {
  home = fs.mkdtempSync(path.join(os.tmpdir(), 'game-buddy-e2e-'));
});

async function stopDaemon() {
  try {
    const info = JSON.parse(fs.readFileSync(path.join(home, 'codie', 'agentd.json'), 'utf8'));
    await fetch(`http://127.0.0.1:${info.port}/shutdown`, { method: 'POST', headers: { authorization: `Bearer ${info.token}` } });
  } catch { /* the daemon never started */ }
}

// On Windows the detached daemon inherits Electron's stdio pipes, so
// app.close() only returns once the daemon is gone: stop it first.
async function closeApp(app) {
  // The daemon is spawned shortly after launch: wait for it, or it would outlive the stop.
  for (let i = 0; i < 100 && !fs.existsSync(path.join(home, 'codie', 'agentd.json')); i++) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  await stopDaemon();
  for (const page of app.windows()) page.on('dialog', dialog => dialog.accept());
  await app.close();
}

test.afterEach(async () => {
  await stopDaemon();
  fs.rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

// `lang`: the app locale the "system" language follows (Electron's --lang).
const launch = async (lang = 'en-US') => {
  const app = await electron.launch({
    args: ['.', `--lang=${lang}`],
    env: { ...process.env, GAME_BUDDY_HOME: path.join(home, 'app'), CODIE_HOME: path.join(home, 'codie') },
  });
  // Shortcut registration has separate unit coverage; do not compete with a real app.
  await app.evaluate(({ globalShortcut }) => { globalShortcut.register = () => true; });
  return app;
};

test('first run opens settings; saved values persist', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    await expect(page.locator('#cooldown')).toHaveValue('60');
    await expect(page.locator('#status')).toContainText(/pair|codie-host/i);
    await expect(page.locator('#hotkey-hint')).toContainText('Ctrl+Alt+G');
    await expect(page.locator('#games-empty')).toBeVisible();
    await expect(page.locator('#avoid-interrupting')).toBeChecked();
    await expect(page.locator('#fast-mode')).toBeChecked();
    await page.locator('.switch', { has: page.locator('#fast-mode') }).click();
    await expect(page.locator('#fast-mode')).not.toBeChecked();
    await expect(page.locator('#chatty')).not.toBeChecked();
    await expect(page.locator('#chatty-hint')).toContainText('cloud');
    await page.locator('.switch', { has: page.locator('#chatty') }).click(); // the drawn switch, as a user clicks it

    await expect(page.locator('#cooldown')).toBeHidden(); // advanced options start folded
    await page.locator('#advanced summary').click();
    await page.locator('#cooldown').fill('90');
    // Keep the isolated test independent of a running app's default hotkey.
    await page.locator('#hotkey').fill('Ctrl+Alt+Shift+F12');
    await page.locator('#manual-process').fill('game.exe');
    await page.locator('#manual-name').fill('Test Game');
    await page.locator('#manual-add').click();
    await expect(page.locator('#games li')).toHaveCount(1);
    await page.locator('#manual-process').fill('game.exe');
    await page.locator('#manual-name').fill('Other Game');
    await page.locator('#manual-add').click();
    await expect(page.locator('#games li.game')).toHaveCount(2);
    await expect(page.locator('#games li.game.off')).toContainText('Test Game (game.exe)');
    await page.locator('#games li.game.off .game-on').click();
    await expect(page.locator('#games li.game.off')).toContainText('Other Game (game.exe)');
    await page.locator('#games li.game.off button').click();
    await expect(page.locator('#games li')).toHaveCount(1);
    await expect(page.locator('#games-empty')).toBeHidden();
    await expect(page.locator('#guide-tips')).toBeChecked();
    await expect(page.locator('#games li .guide-status')).toContainText(/guide wiki|Guide tips/);
    // Reading the numbers first follows the game's type until the user chooses.
    await expect(page.locator('#games li .read-counters input')).not.toBeChecked();
    await page.locator('#games li select.genre').selectOption('strategy');
    await expect(page.locator('#games li .read-counters input')).toBeChecked();
    await page.locator('#games li select.genre').selectOption('card');
    await expect(page.locator('#games li .read-counters input')).not.toBeChecked();
    await page.locator('#games li .read-counters').click();
    await expect(page.locator('#games li textarea.persona')).toBeHidden();
    await page.locator('#games li details.persona-box summary').click();
    await page.locator('#games li textarea.persona').fill('x'.repeat(601));
    await expect(page.locator('#games li .persona-count')).toHaveText('601 characters (suggested: 600 or fewer)');
    await expect(page.locator('#games li .persona-count')).toHaveClass(/over/);
    await page.locator('#games li textarea.persona').fill('Play Paimon.');
    await expect(page.locator('#games li .persona-count')).toHaveText('12 characters (suggested: 600 or fewer)');
    await expect(page.locator('#games li .persona-count')).not.toHaveClass(/over/);
    await expect(page.locator('#save-status')).toHaveText('Saved.');

    await page.reload();
    await expect(page.locator('#fast-mode')).not.toBeChecked();
    await expect(page.locator('#cooldown')).toHaveValue('90');
    await expect(page.locator('#chatty')).toBeChecked();
    await expect(page.locator('#games li')).toContainText('Test Game (game.exe)');
    await expect(page.locator('#games li select.genre')).toHaveValue('card');
    await expect(page.locator('#games li textarea.persona')).toHaveValue('Play Paimon.');
    await expect(page.locator('#games li textarea.persona')).toBeHidden();
    await expect(page.locator('#games li .persona-state')).toHaveText('set');
    await expect(page.locator('#games li .read-counters input')).toBeChecked();
  } finally {
    await closeApp(app);
  }
  const saved = JSON.parse(fs.readFileSync(path.join(home, 'app', 'settings.json'), 'utf8'));
  expect(saved.fastMode).toBe(false);
  expect(saved.cooldownMs).toBe(90000);
  expect(saved.allowList).toEqual([{ process: 'game.exe', name: 'Test Game', genre: 'card', persona: 'Play Paimon.', readCounters: true }]);
  expect(saved.guideTips).toBe(true);
  expect(saved.avoidInterrupting).toBe(true);
  expect(saved.chattyMode).toBe(true);
});

test('invalid values are refused, nothing is written, and the advanced options open', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    await page.locator('#advanced summary').click();
    await page.locator('#cooldown').fill('5');
    await page.locator('#advanced summary').click(); // folded again before automatic validation
    await expect(page.locator('#save-status')).toContainText('cooldownMs');
    await expect(page.locator('#cooldown')).toBeVisible();
  } finally {
    await closeApp(app);
  }
  expect(fs.existsSync(path.join(home, 'app', 'settings.json'))).toBe(false);
});

test('a tray toggle reaches the open window, so Save cannot undo it', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    await expect(page.locator('#enabled')).toBeChecked();
    // The tray cannot be clicked; send what main sends after a successful toggle.
    await app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0].webContents.send('settings', { commentaryEnabled: false, chattyMode: true });
    });
    await expect(page.locator('#enabled')).not.toBeChecked();
    await expect(page.locator('#chatty')).toBeChecked();
  } finally {
    await closeApp(app);
  }
});

test('a tray toggle sets only its own checkbox, so an unsaved edit of the other stays', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    await expect(page.locator('#chatty')).not.toBeChecked();
    await page.locator('.switch', { has: page.locator('#chatty') }).click(); // not saved
    // What main sends after the tray toggles Commentary off.
    await app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0].webContents.send('settings', { commentaryEnabled: false });
    });
    await expect(page.locator('#enabled')).not.toBeChecked();
    await expect(page.locator('#chatty')).toBeChecked();
  } finally {
    await closeApp(app);
  }
});

test('a failed write is shown to the user', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    await expect(page.locator('#cooldown')).toHaveValue('60');
    // A directory where the file belongs makes the final rename fail.
    fs.mkdirSync(path.join(home, 'app', 'settings.json'), { recursive: true });
    await page.locator('#advanced summary').click();
    await page.locator('#cooldown').fill('90');
    await expect(page.locator('#save-status')).toContainText('Not saved:');
    await expect(page.locator('#save')).toHaveText('Retry saving');
    fs.rmdirSync(path.join(home, 'app', 'settings.json'));
    await page.locator('#save').click();
    await expect(page.locator('#save-status')).toHaveText('Saved.');
    await expect(page.locator('#save')).toBeHidden();
  } finally {
    await closeApp(app);
  }
});

test('the page follows a Chinese locale and automatically switches and persists the language', async () => {
  const app = await launch('zh-CN');
  try {
    const page = await app.firstWindow();
    await expect(page.locator('#save')).toBeHidden();
    await expect(page.locator('#status')).toContainText(/配对|codie-host/);

    await app.evaluate(({ ipcMain }) => {
      ipcMain.removeHandler('devices:list');
      ipcMain.handle('devices:list', () => [{ deviceId: 'D1', host: '192.0.2.20', found: true }]);
      ipcMain.removeHandler('pair:begin');
      ipcMain.handle('pair:begin', () => ({ ok: true, code: 'PAIR_STARTED', deviceName: 'Demo' }));
    });
    await page.locator('#scan').click();
    await page.locator('#devices button').click();
    await page.locator('#code').fill('123456');
    await page.locator('#advanced summary').click();
    await page.locator('#hotkey').fill('Ctrl+Alt+Shift+F11');

    await page.locator('#language').selectOption('en');
    await expect(page.locator('#save-status')).toHaveText('Saved.');
    await expect(page.locator('#save')).toBeHidden();
    await expect(page.locator('#status')).toContainText(/pair|codie-host/i);
    await expect(page.locator('#devices button')).toHaveText('Pair');
    await expect(page.locator('#pair-status')).toHaveText('Type the 6-digit code shown on Demo.');
    await expect(page.locator('#code')).toHaveValue('123456');
    await page.locator('#language').selectOption('zh-CN');
    await expect(page.locator('#devices button')).toHaveText('配对');
    await expect(page.locator('#pair-status')).toHaveText('请输入 Demo 屏幕上显示的 6 位配对码。');
    await page.locator('#language').selectOption('en');
    await page.locator('#language').selectOption('ja');
    await expect(page.locator('#save-status')).toHaveText('保存しました。');
    await expect(page.locator('#devices button')).toHaveText('ペアリング');
    await expect(page.locator('#pair-status')).toHaveText('Demoの画面に表示された6桁のコードを入力してください。');
    await expect(page.locator('#code')).toHaveValue('123456');
    await page.evaluate(() => { document.querySelector('footer').style.position = 'static'; });
    await page.screenshot({ path: 'dist/japanese-settings.png', fullPage: true });
    await page.reload();
    await expect(page.locator('#language')).toHaveValue('ja');
    await expect(page.locator('#save')).toBeHidden();
  } finally {
    await closeApp(app);
  }
  const saved = JSON.parse(fs.readFileSync(path.join(home, 'app', 'settings.json'), 'utf8'));
  expect(saved.language).toBe('ja');
});

test('typing keeps focus and pending edits survive closing the window and quitting', async () => {
  const app = await launch();
  let closed = false;
  try {
    const page = await app.firstWindow();
    await page.locator('#advanced summary').click();
    await page.locator('#manual-process').fill('demo.exe');
    await page.locator('#manual-name').fill('Demo Game');
    await page.locator('#manual-add').click();
    await expect(page.locator('#save-status')).toHaveText('Saved.');
    await page.locator('#games .persona-box summary').click();
    await page.locator('#games textarea.persona').fill('Keep me company.');
    await expect(page.locator('#save-status')).toHaveText('Saved.');
    await expect(page.locator('#games textarea.persona')).toBeFocused();
    await page.locator('#games textarea.persona').fill('Last edit before closing.');
    const win = await app.browserWindow(page);
    await win.evaluate(window => window.close());
    await expect.poll(() => app.windows().length).toBe(0);
    const next = app.waitForEvent('window');
    await app.evaluate(({ app }) => app.emit('second-instance'));
    const reopened = await next;
    await expect(reopened.locator('#games textarea.persona')).toHaveValue('Last edit before closing.');
    await reopened.locator('#games .persona-box summary').click();
    await reopened.locator('#games textarea.persona').fill('Last edit before quitting.');
    await closeApp(app);
    closed = true;
    const saved = JSON.parse(fs.readFileSync(path.join(home, 'app', 'settings.json'), 'utf8'));
    expect(saved.allowList[0].persona).toBe('Last edit before quitting.');
  } finally {
    if (!closed) await closeApp(app);
  }
});

test('a Japanese system locale uses Japanese without an explicit language setting', async () => {
  const app = await launch('ja-JP');
  try {
    const page = await app.firstWindow();
    await expect(page.locator('#language')).toHaveValue('system');
    await expect(page.locator('#scan')).toHaveText('デバイスを検索');
    await expect(page.locator('#save')).toBeHidden();
    await expect(page.locator('#games-empty')).toContainText('ゲームがありません');
  } finally {
    await closeApp(app);
  }
});

test('a long window title does not push the game buttons out of the window', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    await page.evaluate(() => window.buddy.listGames()); // let the page's own list arrive first
    await page.locator('#running').evaluate(select => {
      const option = document.createElement('option');
      option.textContent = 'A very long window title '.repeat(20);
      select.prepend(option);
      select.selectedIndex = 0;
    });
    const box = await page.locator('#running-add').boundingBox();
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
  } finally {
    await closeApp(app);
  }
});

test('pairing answers are worded from their codes in the UI language', async () => {
  const app = await launch('zh-CN');
  try {
    const page = await app.firstWindow();
    await expect(page.locator('#cooldown')).toHaveValue('60');
    // No device on the test network: answer the settings IPC as codie-host would.
    await app.evaluate(({ ipcMain }) => {
      ipcMain.removeHandler('devices:list');
      ipcMain.handle('devices:list', () => [
        { deviceId: 'D1', name: 'Desk', host: '10.0.0.2', paired: false, found: true, online: false },
        { deviceId: 'D2', name: 'Living room', host: '10.0.0.3', paired: true, found: true, online: true },
        { deviceId: 'D3', name: 'Offline device', host: '10.0.0.4', paired: true, found: false, online: false },
      ]);
      ipcMain.removeHandler('pair:begin');
      ipcMain.handle('pair:begin', () => ({ ok: false, code: 'DEVICE_UNREACHABLE', message: 'Failed: fetch failed' }));
    });
    await page.locator('#scan').click();
    await expect(page.locator('#devices li > span')).toHaveText(['10.0.0.2', '10.0.0.3', '10.0.0.4']);
    await expect(page.locator('#devices li button')).toHaveCount(2);
    await page.locator('#devices li button').first().click();
    await expect(page.locator('#pair-status')).toHaveText('Codie 没有响应。请确认它已开机，并和这台电脑连着同一个网络。');
  } finally {
    await closeApp(app);
  }
});


test('activity and the last failure update visibly without replacing settings', async () => {
  const app = await launch();
  try {
    const page = await app.firstWindow();
    await expect(page.locator('#status')).toContainText('Pair your Codie');
    await app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0].webContents.send('view', {
        state: 'ready', stateText: 'Test Game: generating or playing commentary',
        errorText: 'Last error: DEVICE_BUSY',
      });
    });
    await expect(page.locator('#status')).toHaveText('Test Game: generating or playing commentary');
    await expect(page.locator('#last-error')).toHaveText('Last error: DEVICE_BUSY');
    await expect(page.locator('#enabled')).toBeChecked();
    await page.screenshot({ path: 'dist/activity-status.png', fullPage: true });
  } finally {
    await closeApp(app);
  }
});
