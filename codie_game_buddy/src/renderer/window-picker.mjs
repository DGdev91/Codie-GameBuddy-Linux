// Window thumbnails and previews stay in this local settings page.
export function setupWindowPicker({ api, t, message, addGame }) {
  const $ = id => document.getElementById(id);
  const dialog = $('window-picker');
  let round = 0;
  let timer;
  let token = null;
  const status = key => message('window-status', translate => translate(`windows.${key}`));
  function resetPreview() {
    token = null;
    $('window-confirm').disabled = true;
    $('window-preview').hidden = true;
    $('window-preview').removeAttribute('src');
    $('window-name').value = '';
  }
  function showPreview(result) {
    if (result.error) { status(['missing', 'capture', 'expired', 'ambiguous', 'name'].includes(result.code) ? result.code : 'failed'); return; }
    token = result.token;
    $('window-preview').src = result.image;
    $('window-preview').hidden = false;
    $('window-name').value = result.title.slice(0, 80);
    $('window-confirm').disabled = false;
    status('confirm-hint');
  }
  async function preview(id, card) {
    const request = ++round;
    resetPreview();
    for (const item of $('window-sources').children) item.setAttribute('aria-pressed', String(item === card));
    status('loading');
    try {
      const result = await api.previewWindow(id);
      if (request === round && dialog.open) showPreview(result);
    } catch { if (request === round) status('failed'); }
  }
  async function refresh() {
    const request = ++round;
    resetPreview();
    $('window-sources').replaceChildren();
    status('loading');
    try {
      const sources = await api.listWindows();
      if (request !== round || !dialog.open) return;
      if (!Array.isArray(sources)) { status('failed'); return; }
      for (const source of sources) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'window-source';
        card.setAttribute('aria-pressed', 'false');
        const image = document.createElement('img');
        image.alt = '';
        if (source.thumbnail) image.src = source.thumbnail;
        const title = document.createElement('span');
        title.textContent = source.title;
        card.append(image, title);
        card.addEventListener('click', () => preview(source.id, card));
        $('window-sources').append(card);
      }
      status(sources.length ? 'pick-hint' : 'empty');
    } catch { if (request === round) status('failed'); }
  }
  function cancelCountdown() {
    clearTimeout(timer);
    timer = null;
    ++round;
    $('window-countdown-cancel').hidden = true;
    $('window-current').disabled = false;
    message('window-countdown', () => '');
  }
  $('window-choose').addEventListener('click', () => {
    cancelCountdown();
    dialog.showModal();
    void refresh();
  });
  $('window-refresh').addEventListener('click', refresh);
  $('window-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { ++round; resetPreview(); $('window-sources').replaceChildren(); });
  $('window-name').addEventListener('input', () => { $('window-confirm').disabled = !token || !$('window-name').value.trim(); });
  $('window-confirm').addEventListener('click', async () => {
    if (!token) return;
    const request = ++round;
    $('window-confirm').disabled = true;
    try {
      const result = await api.selectWindow(token, $('window-name').value);
      if (request !== round || !dialog.open) return;
      if (result.error) { token = null; showPreview(result); return; }
      addGame(result.game);
      dialog.close();
    } catch { if (request === round) { token = null; status('failed'); } }
  });
  $('window-countdown-cancel').addEventListener('click', cancelCountdown);
  $('window-current').addEventListener('click', () => {
    cancelCountdown();
    const request = round;
    let seconds = 5;
    $('window-current').disabled = true;
    $('window-countdown-cancel').hidden = false;
    const tick = async () => {
      if (request !== round) return;
      message('window-countdown', translate => translate('windows.countdown', { seconds }));
      if (seconds-- > 0) { timer = setTimeout(tick, 1000); return; }
      try {
        const result = await api.currentWindow();
        if (request !== round) return;
        cancelCountdown();
        resetPreview();
        $('window-sources').replaceChildren();
        dialog.showModal();
        showPreview(result);
      } catch { if (request === round) { cancelCountdown(); dialog.showModal(); status('failed'); } }
    };
    void tick();
  });
  return { cancelCountdown };
}
