const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const PRESETS = {
  soft: { response: 0.55, damping: 0.62 },
  enter: { response: 0.55, damping: 0.66 },
  press: { response: 0.14, damping: 1 },
  release: { response: 0.38, damping: 0.42 },
  focus: { response: 0.3, damping: 1 },
  settle: { response: 0.42, damping: 0.86 },
  lead: { response: 0.26, damping: 0.6 },
  trail: { response: 0.46, damping: 0.72 },
  sheet: { response: 0.44, damping: 0.66 },
  sheetClose: { response: 0.34, damping: 0.82 },
  islandWidth: { response: 0.42, damping: 0.6 },
  islandHeight: { response: 0.5, damping: 0.64 },
  islandClose: { response: 0.38, damping: 0.72 },
  curtain: { response: 0.62, damping: 0.74 },
  rubber: { response: 0.5, damping: 0.86 },
};

const STABLE = new Set(['press', 'focus']);

export const Motion = {
  get reduced() { return reducedQuery.matches; },
  spring(name) {
    if (reducedQuery.matches && !STABLE.has(name)) return PRESETS.focus;
    return PRESETS[name] || PRESETS.soft;
  },
};
