import { DEFAULT_LOOK, resolveScheme, sanitizeLook } from './look-options.js';

const KEY = 'yph.look';
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

export function readLook() {
  try {
    return sanitizeLook(JSON.parse(window.localStorage.getItem(KEY) || 'null'));
  } catch {
    return { ...DEFAULT_LOOK };
  }
}

export function writeLook(patch) {
  const next = sanitizeLook({ ...readLook(), ...patch });
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function currentScheme(look = readLook()) {
  return resolveScheme(look.scheme, darkQuery.matches);
}

export function applyLook(root = document.documentElement, look = readLook()) {
  root.dataset.scheme = currentScheme(look);
  return look;
}

export function watchLook(listener) {
  const onStorage = (event) => {
    if (event.key === KEY) listener(readLook());
  };
  const onScheme = () => listener(readLook());
  window.addEventListener('storage', onStorage);
  darkQuery.addEventListener('change', onScheme);
  return () => {
    window.removeEventListener('storage', onStorage);
    darkQuery.removeEventListener('change', onScheme);
  };
}
