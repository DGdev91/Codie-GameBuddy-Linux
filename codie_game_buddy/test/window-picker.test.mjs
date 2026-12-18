import assert from 'node:assert/strict';
import test from 'node:test';
import { createWindowPicker } from '../src/main/window-picker.mjs';
import { matchAllowList } from '../src/main/trigger.mjs';
import { validateSettings } from '../src/main/settings.mjs';

function fixture() {
  let time = 0;
  let windows = [{ id: 7, pid: 42, title: 'Game A', path: 'C:\\Games\\game.exe' }];
  const capture = { listWindowSources: async () => windows, listWindows: async () => windows,
    foreground: async () => windows[0], captureJpeg: async () => Buffer.from('jpeg') };
  const picker = createWindowPicker({ capture, now: () => time, games: () => [{ windowTarget: { title: 'Game A' } }] });
  return { picker, capture, windows, setWindows: value => { windows = value; }, advance: () => { time = 120001; } };
}

test('preview confirms a fresh window; native handles and image bytes are never saved', async () => {
  const { picker } = fixture();
  const preview = await picker.preview(7);
  assert.match(preview.image, /^data:image\/jpeg;base64,/);
  const result = await picker.select(preview.token, ' My Game ');
  assert.deepEqual(result.game, { name: 'My Game', process: 'game.exe', windowTarget: { title: 'Game A', path: 'C:\\Games\\game.exe' } });
  assert.deepEqual(validateSettings({ allowList: [result.game] }).errors, []);
  assert.equal((await picker.select(preview.token, 'Game')).code, 'expired');
});

test('source windows without executable paths can be selected and persisted', async () => {
  const { picker, setWindows } = fixture();
  setWindows([{ id: 7, pid: 42, title: 'Web Game', path: '' }]);
  const preview = await picker.preview(7);
  const result = await picker.select(preview.token, 'Game');
  assert.deepEqual(result.game, { name: 'Game', windowTarget: { title: 'Web Game' } });
  assert.deepEqual(validateSettings({ allowList: [result.game] }).settings.allowList, [result.game]);
});

test('closed windows, reused handles, and title changes invalidate confirmation', async () => {
  for (const change of [() => [], w => [{ ...w, pid: 99 }], w => [{ ...w, title: 'Other page' }]]) {
    const { picker, windows, setWindows } = fixture();
    const preview = await picker.preview(7);
    setWindows(change(windows[0]));
    assert.equal((await picker.select(preview.token, 'Game')).code, 'missing');
  }
});

test('expired previews and ambiguous titles require a new selection', async () => {
  const f = fixture();
  const preview = await f.picker.preview(7);
  f.advance();
  assert.equal((await f.picker.select(preview.token, 'Game')).code, 'expired');
  const next = await f.picker.preview(7);
  f.setWindows([...f.windows, { ...f.windows[0], id: 8 }]);
  assert.equal((await f.picker.select(next.token, 'Game')).code, 'ambiguous');
});

test('missing windows and unavailable captures have actionable errors', async () => {
  const { picker, capture } = fixture();
  assert.equal((await picker.preview(8)).code, 'missing');
  capture.captureJpeg = async () => null;
  assert.equal((await picker.current()).code, 'capture');
});

test('window bindings distinguish games in one executable and never fall back to it', async () => {
  const a = { process: 'browser.exe', name: 'A', windowTarget: { title: 'Game A' } };
  const b = { process: 'browser.exe', name: 'B', windowTarget: { title: 'Game B' } };
  const win = { path: 'C:\\browser.exe', title: 'Game B' };
  assert.equal(matchAllowList(win, [a, b]), b);
  assert.equal(matchAllowList({ ...win, title: 'Private tab' }, [a, b]), null);
  assert.equal(matchAllowList(win, [a, { ...b, off: true }]), null);
});

test('ambiguous foreground targets pause automatic matching', async () => {
  const { picker, windows, setWindows } = fixture();
  const game = { name: 'A', windowTarget: { title: 'Game A' } };
  assert.equal(matchAllowList(await picker.foreground(), [game]), game);
  setWindows([...windows, { ...windows[0], id: 8 }]);
  assert.equal(matchAllowList(await picker.foreground(), [game]), null);
});

test('malformed targets and duplicate bindings are rejected without weakening legacy validation', () => {
  for (const windowTarget of [null, {}, { title: '' }, { title: 12 }, { title: 'A', path: 1 }]) {
    assert.deepEqual(validateSettings({ allowList: [{ name: 'A', windowTarget }] }).errors, ['allowList']);
  }
  const game = { name: 'A', windowTarget: { title: 'A' } };
  assert.deepEqual(validateSettings({ allowList: [game, { ...game, name: 'B' }] }).errors, ['allowList']);
  assert.deepEqual(validateSettings({ allowList: [{ name: 'A' }] }).errors, ['allowList']);
});
