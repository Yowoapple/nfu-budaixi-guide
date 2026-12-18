import { env } from './env.js';

export function registerServiceWorker() {
  if (!import.meta.env.PROD || env.native || !('serviceWorker' in navigator)) return;
  const base = import.meta.env.BASE_URL;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => {});
  }, { once: true });
}
