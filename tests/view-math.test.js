import { describe, expect, it } from 'vitest';
import { horizontalFov, project, viewLimits, wrapDegrees } from '../src/app/panorama/view-math.js';

describe('panorama view math', () => {
  it('derives horizontal fov from vertical fov and aspect', () => {
    expect(horizontalFov(90, 1)).toBeCloseTo(90, 5);
    expect(horizontalFov(61, 412 / 915)).toBeLessThan(61);
  });

  it('limits a partial panorama so the edges never show', () => {
    const lim = viewLimits({ span: { h: 100, v: 61 }, wrap: false, fov: 61, aspect: 0.45, fovRange: [24, 61] });
    expect(lim.pitch).toBe(0);
    expect(lim.yaw).toBeGreaterThan(30);
    expect(lim.maxFov).toBe(61);
  });

  it('leaves yaw free on a full panorama', () => {
    expect(viewLimits({ span: { h: 360, v: 180 }, wrap: true, fov: 75, aspect: 0.5, fovRange: [35, 100] }).yaw).toBeNull();
  });

  it('projects the view center to the screen center and hides points behind', () => {
    const view = { yaw: 20, pitch: 5, fov: 70 };
    const point = project({ yaw: 20, pitch: 5 }, view, 400, 800);
    expect(point.x).toBeCloseTo(200, 3);
    expect(point.y).toBeCloseTo(400, 3);
    expect(project({ yaw: 200, pitch: 0 }, view, 400, 800)).toBeNull();
  });

  it('wraps degrees into -180..180', () => {
    expect(wrapDegrees(190)).toBe(-170);
    expect(wrapDegrees(-190)).toBe(170);
  });
});
