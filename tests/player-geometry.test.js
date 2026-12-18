import { describe, expect, it } from 'vitest';
import { clockLabel, frameAt, landscapeFrame, mediaBox, rectFrame } from '../src/app/player/player-geometry.js';

describe('video player geometry', () => {
  it('turns a portrait screen into a rotated landscape frame', () => {
    expect(landscapeFrame(412, 915)).toEqual({ cx: 206, cy: 457.5, w: 915, h: 412, angle: 90 });
    expect(landscapeFrame(915, 412).angle).toBe(0);
  });

  it('starts on the hero rect and ends on the target', () => {
    const from = rectFrame({ left: 0, top: 0, width: 412, height: 695 });
    const to = landscapeFrame(412, 915);
    expect(frameAt(from, to, 0)).toEqual(from);
    expect(frameAt(from, to, 1)).toEqual(to);
  });

  it('covers the hero at the start and contains the film at the end', () => {
    const ratio = 16 / 9;
    const start = mediaBox({ w: 412, h: 695 }, ratio, 0);
    expect(start.height).toBeCloseTo(695, 5);
    expect(start.width).toBeGreaterThan(412);
    const end = mediaBox({ w: 915, h: 412 }, ratio, 1);
    expect(end.height).toBeCloseTo(412, 5);
    expect(end.width).toBeCloseTo(412 * ratio, 5);
    expect(end.left).toBeCloseTo((915 - 412 * ratio) / 2, 5);
  });

  it('formats playback time', () => {
    expect(clockLabel(0)).toBe('0:00');
    expect(clockLabel(65.9)).toBe('1:05');
    expect(clockLabel(Number.NaN)).toBe('0:00');
  });
});
