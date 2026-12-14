(() => {
  if(document.documentElement.classList.contains('participant-reader'))return;
  const storageKey = 'forum-programme-publisher';
  const incoming = /^#broadcast=([A-Za-z0-9_-]{43})$/.exec(location.hash);
  if (incoming) {
    sessionStorage.setItem(storageKey, incoming[1]);
    history.replaceState(null, '', location.pathname + location.search);
  }
  const token = sessionStorage.getItem(storageKey);
  if (!token) return;
  let slot, sending = false;
  async function publish() {
    if (sending || !slot) return;
    sending = true;
    const current = slot;
    try {
      const response = await fetch(window.ARRIVAL_SERVICE_ORIGIN + '/api/forum-programme', {
        method: 'POST', headers: {'Content-Type': 'text/plain'}, credentials: 'omit',
        body: JSON.stringify({...current, token}), signal: AbortSignal.timeout(10000)
      });
      if (response.status === 403) {
        sessionStorage.removeItem(storageKey);
        clearInterval(timer);
        window.publishForumSlot = null;
      }
    } catch {} finally {
      sending = false;
      if (current !== slot && window.publishForumSlot) publish();
    }
  }
  window.publishForumSlot = (day, key) => {
    if (slot?.day === day && slot.key === key) return;
    slot = {day, key}; publish();
  };
  const timer = setInterval(publish, 25000);
})();
