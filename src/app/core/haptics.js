import { Settings } from '../services/settings.js';

function vibrate(pattern) {
  if (!Settings.haptics) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {}
}

export const Haptics = {
  tick() { vibrate(6); },
  select() { vibrate(10); },
  bump() { vibrate([14, 40, 10]); },
  success() { vibrate([12, 70, 22]); },
  stamp() { vibrate([24, 30, 8]); },
};
