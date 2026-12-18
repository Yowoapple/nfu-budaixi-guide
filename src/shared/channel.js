export const MESSAGES = Object.freeze({
  tone: 'yph:status-tone',
  replaySplash: 'yph:replay-splash',
  hello: 'yph:hello',
  island: 'yph:island',
});

export function post(target, type, detail = {}) {
  if (!target) return;
  target.postMessage({ type, detail }, window.location.origin);
}

export function listen(type, handler) {
  const onMessage = (event) => {
    if (event.origin !== window.location.origin) return;
    if (!event.data || event.data.type !== type) return;
    handler(event.data.detail || {}, event);
  };
  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}
