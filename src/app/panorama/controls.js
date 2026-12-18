import { createVelocityTracker } from '../core/velocity.js';
import { horizontalFov } from './view-math.js';

const DOUBLE_TAP_MS = 280;
const TAP_SLOP = 8;

export function createPanoramaControls(surface, camera, { onFirstMove, onTap } = {}) {
  const pointers = new Map();
  const tracker = createVelocityTracker();
  let pinch = null;
  let lastTap = 0;
  let moved = false;
  let firstMoveFired = false;
  let shown = null;

  function scale() {
    const width = surface.clientWidth || 1;
    const height = surface.clientHeight || 1;
    const fov = camera.fov;
    return { x: horizontalFov(fov, width / height) / width, y: fov / height };
  }

  function distance() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  surface.addEventListener('pointerdown', (event) => {
    surface.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
    camera.stop();
    if (pointers.size === 1) {
      moved = false;
      camera.beginDrag();
      tracker.reset(event.clientX, event.clientY);
    } else if (pointers.size === 2) {
      pinch = { distance: distance(), fov: camera.fov };
    }
  });

  surface.addEventListener('pointermove', (event) => {
    const point = pointers.get(event.pointerId);
    if (!point) return;
    const dx = event.clientX - point.x;
    const dy = event.clientY - point.y;
    point.x = event.clientX;
    point.y = event.clientY;
    if (pinch && pointers.size >= 2) {
      camera.setFov(pinch.fov * (pinch.distance / Math.max(1, distance())));
      return;
    }
    if (Math.hypot(event.clientX - point.startX, event.clientY - point.startY) > TAP_SLOP) moved = true;
    if (!moved) return;
    if (!firstMoveFired) {
      firstMoveFired = true;
      onFirstMove?.();
    }
    tracker.add(event.clientX, event.clientY);
    const k = scale();
    shown = camera.dragBy(-dx * k.x, dy * k.y);
  });

  function end(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (pinch) {
      if (pointers.size < 2) {
        pinch = null;
        camera.settleZoom();
      }
      if (pointers.size === 1) {
        const [rest] = pointers.values();
        tracker.reset(rest.x, rest.y);
        camera.beginDrag();
      }
      if (pointers.size > 0) return;
      camera.endDrag(0, 0, shown);
      shown = null;
      return;
    }
    if (pointers.size > 0) return;
    const k = scale();
    const velocity = tracker.get();
    camera.endDrag(moved ? -velocity.x * k.x : 0, moved ? velocity.y * k.y : 0, moved ? shown : null);
    shown = null;
    if (!moved && event.type === 'pointerup') {
      const now = performance.now();
      if (now - lastTap < DOUBLE_TAP_MS) {
        lastTap = 0;
        camera.zoomTo(camera.fovTarget > 55 ? 40 : 75);
      } else {
        lastTap = now;
        onTap?.(event);
      }
    }
  }

  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);

  surface.addEventListener('wheel', (event) => {
    event.preventDefault();
    camera.zoomBy(1 + Math.max(-0.4, Math.min(0.4, event.deltaY * 0.0015)));
  }, { passive: false });

  return {
    reset() {
      firstMoveFired = false;
    },
  };
}
