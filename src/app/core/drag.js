import { createVelocityTracker } from './velocity.js';

const DEFAULT_THRESHOLD = 6;

export function createDrag(element, handlers = {}) {
  const threshold = handlers.threshold ?? DEFAULT_THRESHOLD;
  const tracker = createVelocityTracker();
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dragging = false;
  let moved = false;

  function accepts(event) {
    if (handlers.accept && !handlers.accept(event)) return false;
    return event.button === 0 || event.pointerType !== 'mouse';
  }

  function onDown(event) {
    if (pointerId !== null || !accepts(event)) return;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    dragging = false;
    moved = false;
    tracker.reset(event.clientX, event.clientY);
    handlers.onPress?.(event);
  }

  function onMove(event) {
    if (event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    tracker.add(event.clientX, event.clientY);
    if (!dragging) {
      if (Math.hypot(dx, dy) < threshold) return;
      if (handlers.axis === 'y' && Math.abs(dx) > Math.abs(dy)) return release(event, true);
      if (handlers.axis === 'x' && Math.abs(dy) > Math.abs(dx)) return release(event, true);
      dragging = true;
      moved = true;
      element.setPointerCapture?.(pointerId);
      handlers.onStart?.({ x: startX, y: startY, event });
    }
    handlers.onMove?.({ dx, dy, x: event.clientX, y: event.clientY, event });
  }

  function release(event, cancelled = false) {
    if (event.pointerId !== pointerId) return;
    const wasDragging = dragging;
    pointerId = null;
    dragging = false;
    if (wasDragging) {
      handlers.onEnd?.({ dx: event.clientX - startX, dy: event.clientY - startY, velocity: tracker.get(), cancelled, event });
    } else {
      handlers.onRelease?.({ cancelled, event });
    }
  }

  function onUp(event) {
    release(event, false);
  }

  function onCancel(event) {
    release(event, true);
  }

  function onClick(event) {
    if (moved) {
      event.preventDefault();
      event.stopPropagation();
      moved = false;
    }
  }

  element.addEventListener('pointerdown', onDown);
  element.addEventListener('pointermove', onMove);
  element.addEventListener('pointerup', onUp);
  element.addEventListener('pointercancel', onCancel);
  element.addEventListener('click', onClick, true);

  return {
    get dragging() { return dragging; },
    destroy() {
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onUp);
      element.removeEventListener('pointercancel', onCancel);
      element.removeEventListener('click', onClick, true);
    },
  };
}
