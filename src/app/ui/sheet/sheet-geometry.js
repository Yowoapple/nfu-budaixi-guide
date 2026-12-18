import { lerp } from '../../motion/math.js';

export function insetsBetween(source, sheet) {
  return {
    top: source.top - sheet.top,
    right: sheet.right - source.right,
    bottom: sheet.bottom - source.bottom,
    left: source.left - sheet.left,
  };
}

export function morphFrame(insets, sourceRadius, sheetRadius, p) {
  const k = 1 - p;
  return {
    top: insets.top * k,
    right: insets.right * k,
    bottom: insets.bottom * k,
    left: insets.left * k,
    radius: lerp(sourceRadius, sheetRadius, p),
  };
}

export function clipPathOf(frame) {
  const f = (value) => `${Math.max(0, value).toFixed(2)}px`;
  return `inset(${f(frame.top)} ${f(frame.right)} ${f(frame.bottom)} ${f(frame.left)} round ${f(frame.radius)})`;
}
