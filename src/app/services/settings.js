const HAPTICS_KEY = 'yph.haptics';

export const Settings = {
  get haptics() {
    try {
      return window.localStorage.getItem(HAPTICS_KEY) !== 'off';
    } catch {
      return true;
    }
  },
  set haptics(on) {
    try {
      window.localStorage.setItem(HAPTICS_KEY, on ? 'on' : 'off');
    } catch {}
  },
};
