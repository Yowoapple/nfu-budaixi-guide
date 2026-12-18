import { createMotion } from '../../motion/animator.js';
import { clamp, rubberClamp } from '../../motion/math.js';
import { Motion } from '../../motion/presets.js';
import { createVelocityTracker } from '../../core/velocity.js';

const TAP_SLOP = 8;
const DOUBLE_TAP_MS = 280;

export function createZoomPan(viewport, content, { minScale = 1, maxScale = 3, onTap } = {}) {
  const motion = createMotion({ x: 0, y: 0, s: 1 });
  const tracker = createVelocityTracker();
  const pointers = new Map();
  let pinch = null;
  let moved = false;
  let lastTap = 0;
  let base = { w: 1, h: 1 };
  let insetBottom = 0;

  motion.onUpdate(({ x, y, s }) => {
    content.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
  });

  function measure() {
    base = { w: content.offsetWidth, h: content.offsetHeight };
  }

  function bounds(s) {
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight - insetBottom;
    const w = base.w * s;
    const h = base.h * s;
    const x = w <= vw ? [(vw - w) / 2, (vw - w) / 2] : [vw - w, 0];
    const y = h <= vh ? [(vh - h) / 2, (vh - h) / 2] : [vh - h, 0];
    return { x, y };
  }

  function settle(velocity = { x: 0, y: 0 }) {
    const s = clamp(motion.get('s'), minScale, maxScale);
    const b = bounds(s);
    const project = (v) => v * 0.18;
    const x = clamp(motion.get('x') + project(velocity.x), b.x[0], b.x[1]);
    const y = clamp(motion.get('y') + project(velocity.y), b.y[0], b.y[1]);
    motion.to({ x, y, s }, { per: { x: Motion.spring('settle'), y: Motion.spring('settle'), s: Motion.spring('settle') }, velocity: { x: velocity.x, y: velocity.y } });
  }

  function zoomAround(px, py, nextScale, animate = true) {
    const s = motion.get('s');
    const target = clamp(nextScale, minScale * 0.85, maxScale * 1.15);
    const k = target / s;
    const x = px - (px - motion.get('x')) * k;
    const y = py - (py - motion.get('y')) * k;
    if (animate) {
      const clampedS = clamp(target, minScale, maxScale);
      const k2 = clampedS / s;
      const b = bounds(clampedS);
      motion.to({ s: clampedS, x: clamp(px - (px - motion.get('x')) * k2, b.x[0], b.x[1]), y: clamp(py - (py - motion.get('y')) * k2, b.y[0], b.y[1]) }, Motion.spring('soft'));
    } else {
      motion.set({ s: target, x, y });
    }
  }

  function local(event) {
    const rect = viewport.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  viewport.addEventListener('pointerdown', (event) => {
    viewport.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { ...local(event), sx: event.clientX, sy: event.clientY });
    motion.stop();
    if (pointers.size === 1) {
      moved = false;
      tracker.reset(event.clientX, event.clientY);
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: motion.get('s') };
    }
  });

  viewport.addEventListener('pointermove', (event) => {
    const point = pointers.get(event.pointerId);
    if (!point) return;
    const next = local(event);
    const dx = next.x - point.x;
    const dy = next.y - point.y;
    point.x = next.x;
    point.y = next.y;
    if (pinch && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAround((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.s * (d / pinch.d), false);
      pinch = { d, s: motion.get('s') };
      moved = true;
      return;
    }
    if (Math.hypot(event.clientX - point.sx, event.clientY - point.sy) > TAP_SLOP) moved = true;
    if (!moved) return;
    tracker.add(event.clientX, event.clientY);
    const b = bounds(motion.get('s'));
    const dim = viewport.clientWidth * 0.4;
    const rawX = motion.get('x') + dx;
    const rawY = motion.get('y') + dy;
    motion.set({ x: rubberClamp(rawX, b.x[0], b.x[1], dim), y: rubberClamp(rawY, b.y[0], b.y[1], dim) });
  });

  function end(event) {
    if (!pointers.has(event.pointerId)) return;
    const point = pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    if (pinch && pointers.size < 2) pinch = null;
    if (pointers.size > 0) return;
    if (!moved && event.type === 'pointerup') {
      const now = performance.now();
      if (now - lastTap < DOUBLE_TAP_MS) {
        lastTap = 0;
        zoomAround(point.x, point.y, motion.get('s') > minScale * 1.4 ? minScale : minScale * 2);
        return;
      }
      lastTap = now;
      onTap?.(event);
      return;
    }
    settle(moved ? tracker.get() : undefined);
  }

  viewport.addEventListener('pointerup', end);
  viewport.addEventListener('pointercancel', end);
  viewport.addEventListener('wheel', (event) => {
    event.preventDefault();
    const p = local(event);
    zoomAround(p.x, p.y, motion.get('s') * (1 - Math.max(-0.3, Math.min(0.3, event.deltaY * 0.002))));
  }, { passive: false });

  return {
    reset() {
      measure();
      const b = bounds(minScale);
      motion.set({ s: minScale, x: b.x[0], y: b.y[0] });
    },
    focus(point) {
      measure();
      const s = clamp(motion.get('s'), minScale, maxScale);
      const vw = viewport.clientWidth;
      const vh = viewport.clientHeight - insetBottom;
      const b = bounds(s);
      const x = clamp(vw / 2 - point.x * s, b.x[0], b.x[1]);
      const y = clamp(vh / 2 - point.y * s, b.y[0], b.y[1]);
      motion.to({ x, y }, Motion.spring('soft'));
    },
    measure,
    setInset(bottom) {
      insetBottom = Math.max(0, bottom);
    },
    settle,
  };
}
