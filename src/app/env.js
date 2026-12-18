const params = new URLSearchParams(window.location.search);
const capacitor = window.Capacitor;

export const env = Object.freeze({
  embedded: window.self !== window.top,
  framed: params.has('frame'),
  solo: params.has('solo'),
  native: Boolean(capacitor && typeof capacitor.isNativePlatform === 'function' && capacitor.isNativePlatform()),
});

export function shouldOpenStage() {
  if (env.embedded || env.native || env.solo) return false;
  return window.matchMedia('(min-width: 720px) and (pointer: fine)').matches;
}

export function stageUrl() {
  return new URL(`${import.meta.env.BASE_URL}stage/`, window.location.origin).href;
}

export function markDeviceFrame(root = document.documentElement) {
  if (env.embedded && env.framed) root.dataset.deviceFrame = 'android';
}
