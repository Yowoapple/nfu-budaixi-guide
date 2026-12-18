import { describe, expect, it } from 'vitest';
import { contentReveal, heroFrame, underlayShift } from '../src/app/nav/page-motion.js';
import { mapsUrl } from '../src/app/screens/guide/guide-sections.js';
import { ISLAND_SHAPES, layerOpacity, shapeFor } from '../src/app/ui/island/island-geometry.js';

describe('page transitions', () => {
  const from = { left: 20, top: 500, width: 372, height: 279, radius: 26 };
  const to = { left: 0, top: 0, width: 412, height: 309, radius: 0 };

  it('starts on the card and ends on the hero', () => {
    expect(heroFrame(from, to, 0)).toEqual(from);
    expect(heroFrame(from, to, 1)).toEqual(to);
  });

  it('reveals content only in the second half', () => {
    expect(contentReveal(0.2)).toBe(0);
    expect(contentReveal(1)).toBe(1);
  });

  it('shifts the page underneath by a parallax amount', () => {
    expect(underlayShift(1, 400)).toBeCloseTo(-112);
    expect(underlayShift(0, 400)).toBeCloseTo(0);
  });
});

describe('maps link', () => {
  it('encodes the place query', () => {
    expect(mapsUrl('雲林故事館 虎尾')).toBe('https://www.google.com/maps/search/?api=1&query=%E9%9B%B2%E6%9E%97%E6%95%85%E4%BA%8B%E9%A4%A8%20%E8%99%8E%E5%B0%BE');
  });
});

describe('island action notice', () => {
  it('is wider than a plain notice and shows the notice layer', () => {
    expect(shapeFor('action', 412).w).toBeGreaterThan(ISLAND_SHAPES.notice.w);
    expect(layerOpacity('action').notice).toBe(1);
  });
});
