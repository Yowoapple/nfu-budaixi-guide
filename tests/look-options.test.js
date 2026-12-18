import { describe, expect, it } from 'vitest';
import { DEFAULT_LOOK, resolveScheme, sanitizeLook } from '../src/shared/look-options.js';

describe('sanitizeLook', () => {
  it('falls back to defaults for missing or invalid input', () => {
    expect(sanitizeLook(null)).toEqual(DEFAULT_LOOK);
    expect(sanitizeLook({ scheme: 'sepia' })).toEqual(DEFAULT_LOOK);
  });

  it('keeps a valid scheme and drops unknown keys', () => {
    expect(sanitizeLook({ accent: 'amber', scheme: 'light' })).toEqual({ scheme: 'light' });
  });
});

describe('resolveScheme', () => {
  it('honours explicit choices', () => {
    expect(resolveScheme('dark', false)).toBe('dark');
    expect(resolveScheme('light', true)).toBe('light');
  });

  it('follows the system when automatic', () => {
    expect(resolveScheme('auto', true)).toBe('dark');
    expect(resolveScheme('auto', false)).toBe('light');
  });
});
