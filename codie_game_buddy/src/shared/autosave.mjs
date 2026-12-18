// Serialize writes and flush edits made while an earlier write was in flight.
export function createAutosave({ save, onPending = () => {}, delayMs = 350 }) {
  let revision = 0;
  let savedRevision = 0;
  let timer = null;
  let running = null;

  async function flush() {
    clearTimeout(timer);
    if (running) {
      await running;
      return flush();
    }
    if (revision === savedRevision) return true;
    const started = revision;
    running = Promise.resolve().then(() => save(() => revision === started)).catch(() => false);
    let ok;
    try {
      ok = await running;
    } finally {
      running = null;
    }
    if (ok) savedRevision = started;
    return revision !== started ? flush() : Boolean(ok);
  }

  return {
    schedule(immediate = false) {
      revision++;
      clearTimeout(timer);
      onPending();
      if (immediate) void flush();
      else timer = setTimeout(() => { void flush(); }, delayMs);
    },
    flush,
    get pending() { return revision !== savedRevision; },
  };
}
