import { clamp, lerp } from '../motion/math.js';

export function rectFrame(rect) {
  return { cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2, w: rect.width, h: rect.height, angle: 0 };
}

export function landscapeFrame(width, height) {
  if (height > width) return { cx: width / 2, cy: height / 2, w: height, h: width, angle: 90 };
  return { cx: width / 2, cy: height / 2, w: width, h: height, angle: 0 };
}

export function frameAt(from, to, p) {
  const k = clamp(p, 0, 1.06);
  return {
    cx: lerp(from.cx, to.cx, k),
    cy: lerp(from.cy, to.cy, k),
    w: lerp(from.w, to.w, k),
    h: lerp(from.h, to.h, k),
    angle: lerp(from.angle, to.angle, k),
  };
}

export function mediaBox(frame, ratio, p, start = [0.52, 0.3]) {
  const t = clamp(p, 0, 1);
  const cover = Math.max(frame.w / ratio, frame.h);
  const contain = Math.min(frame.w / ratio, frame.h);
  const scale = lerp(cover, contain, t);
  const width = scale * ratio;
  const height = scale;
  return {
    left: (frame.w - width) * lerp(start[0], 0.5, t),
    top: (frame.h - height) * lerp(start[1], 0.5, t),
    width,
    height,
  };
}

export const playerFade = {
  frame(p) {
    return clamp(p / 0.15, 0, 1);
  },
  backdrop(p) {
    return clamp(p, 0, 1);
  },
  still(p) {
    return 1 - clamp((p - 0.1) / 0.45, 0, 1);
  },
  ui(p) {
    return clamp((p - 0.7) / 0.3, 0, 1);
  },
};

export function clockLabel(seconds) {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
