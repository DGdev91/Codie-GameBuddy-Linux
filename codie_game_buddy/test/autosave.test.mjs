import assert from 'node:assert/strict';
import test from 'node:test';
import { createAutosave } from '../src/shared/autosave.mjs';

test('typing is coalesced and flushing saves the latest edit before the delay', async () => {
  const written = [];
  let value = '';
  const auto = createAutosave({ save: async () => { written.push(value); return true; } });
  value = 'a'; auto.schedule();
  value = 'ab'; auto.schedule();
  value = 'abc'; auto.schedule();
  assert.deepEqual(written, []);
  assert.equal(await auto.flush(), true);
  assert.deepEqual(written, ['abc']);
  assert.equal(auto.pending, false);
  await auto.flush();
  assert.deepEqual(written, ['abc']);
});

test('edits made during a write are saved afterwards and stale responses are identified', async () => {
  let finishFirst;
  const written = [];
  const current = [];
  let value = 'first';
  const auto = createAutosave({ save: async isCurrent => {
    written.push(value);
    if (written.length === 1) await new Promise(resolve => { finishFirst = resolve; });
    current.push(isCurrent());
    return true;
  } });
  auto.schedule();
  const pending = auto.flush();
  await new Promise(resolve => setImmediate(resolve));
  value = 'latest'; auto.schedule(true);
  assert.deepEqual(written, ['first']);
  finishFirst();
  assert.equal(await pending, true);
  assert.deepEqual(written, ['first', 'latest']);
  assert.deepEqual(current, [false, true]);
  assert.equal(auto.pending, false);
});

test('failed writes keep the edit pending and a later retry can save it', async () => {
  let succeeds = false;
  const auto = createAutosave({ save: async () => succeeds });
  auto.schedule();
  assert.equal(await auto.flush(), false);
  assert.equal(auto.pending, true);
  succeeds = true;
  assert.equal(await auto.flush(), true);
  assert.equal(auto.pending, false);
});

test('a rejected write is reported as unsaved without losing the pending edit', async () => {
  const auto = createAutosave({ save: async () => { throw new Error('disk unavailable'); } });
  auto.schedule();
  assert.equal(await auto.flush(), false);
  assert.equal(auto.pending, true);
});
