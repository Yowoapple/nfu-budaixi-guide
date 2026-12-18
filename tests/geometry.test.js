import { describe, expect, it } from 'vitest';
import { clipPathOf, insetsBetween, morphFrame } from '../src/app/ui/sheet/sheet-geometry.js';
import { layerOpacity, shapeFor } from '../src/app/ui/island/island-geometry.js';
import { rubber, rubberClamp } from '../src/app/motion/math.js';
import { bookingCode } from '../src/app/services/api.js';

describe('sheet morph geometry', () => {
  const sheet = { top: 400, right: 404, bottom: 900, left: 8 };
  const source = { top: 820, right: 180, bottom: 872, left: 20 };

  it('starts exactly on the source button', () => {
    const insets = insetsBetween(source, sheet);
    const frame = morphFrame(insets, 26, 32, 0);
    expect(frame).toMatchObject({ top: 420, left: 12, right: 224, bottom: 28, radius: 26 });
  });

  it('ends on the full sheet', () => {
    const frame = morphFrame(insetsBetween(source, sheet), 26, 32, 1);
    expect(clipPathOf(frame)).toBe('inset(0.00px 0.00px 0.00px 0.00px round 32.00px)');
  });

  it('never produces negative insets on overshoot', () => {
    expect(clipPathOf(morphFrame(insetsBetween(source, sheet), 26, 32, 1.1))).not.toContain('-');
  });
});

describe('island geometry', () => {
  it('expands to the screen width minus margins, capped', () => {
    expect(shapeFor('expanded', 412).w).toBe(388);
    expect(shapeFor('expanded', 1000).w).toBe(400);
  });

  it('shows exactly one content layer per state', () => {
    expect(layerOpacity('compact')).toEqual({ compact: 1, notice: 0, expanded: 0 });
    expect(layerOpacity('hidden')).toEqual({ compact: 0, notice: 0, expanded: 0 });
  });
});

describe('rubber band', () => {
  it('resists more the further it is pulled', () => {
    expect(rubber(100, 320)).toBeLessThan(100);
    expect(rubber(400, 320)).toBeLessThan(320);
    expect(rubber(-50, 320)).toBeLessThan(0);
  });

  it('only resists outside the range', () => {
    expect(rubberClamp(5, 0, 10, 20)).toBe(5);
    expect(rubberClamp(15, 0, 10, 20)).toBeLessThan(15);
  });
});

describe('booking code', () => {
  it('encodes the session date', () => {
    expect(bookingCode(new Date('2026-12-19T14:30:00'), () => 0.5)).toBe('YL-1219-5500');
  });
});
