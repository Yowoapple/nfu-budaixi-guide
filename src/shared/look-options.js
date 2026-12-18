export const SCHEMES = [
  { id: 'auto', label: '跟隨系統' },
  { id: 'dark', label: '深色' },
  { id: 'light', label: '淺色' },
];

export const DEFAULT_LOOK = Object.freeze({ scheme: 'auto' });

export function sanitizeLook(input) {
  const source = input && typeof input === 'object' ? input : {};
  const scheme = SCHEMES.some((item) => item.id === source.scheme) ? source.scheme : DEFAULT_LOOK.scheme;
  return { scheme };
}

export function resolveScheme(scheme, prefersDark) {
  if (scheme === 'dark' || scheme === 'light') return scheme;
  return prefersDark ? 'dark' : 'light';
}
