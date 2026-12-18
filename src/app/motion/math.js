export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function progress(value, from, to) {
  if (from === to) return 0;
  return clamp((value - from) / (to - from), 0, 1);
}

export function rubber(offset, dimension, constant = 0.55) {
  const sign = Math.sign(offset);
  const distance = Math.abs(offset);
  return sign * (1 - 1 / ((distance * constant) / dimension + 1)) * dimension;
}

export function rubberClamp(value, min, max, dimension) {
  if (value < min) return min + rubber(value - min, dimension);
  if (value > max) return max + rubber(value - max, dimension);
  return value;
}

export function projectRelease(velocity, decelerationRate = 0.998) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}
