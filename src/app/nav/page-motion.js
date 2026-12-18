import { clamp, lerp } from '../motion/math.js';

export function heroFrame(from, to, p) {
  const k = clamp(p, 0, 1.08);
  return {
    left: lerp(from.left, to.left, k),
    top: lerp(from.top, to.top, k),
    width: lerp(from.width, to.width, k),
    height: lerp(from.height, to.height, k),
    radius: lerp(from.radius, to.radius, clamp(p, 0, 1)),
  };
}

export function contentReveal(p) {
  return clamp((p - 0.35) / 0.65, 0, 1);
}

export function crossfadeSource(p) {
  return clamp(1 - p / 0.45, 0, 1);
}

export function crossfadeClone(p) {
  return clamp(p / 0.2, 0, 1);
}

export function underlayShift(progress, width) {
  return -width * 0.28 * clamp(progress, 0, 1);
}
