import { createMotion } from '../motion/animator.js';
import { rubber } from '../motion/math.js';
import { Motion } from '../motion/presets.js';
import { createVelocityTracker } from './velocity.js';

const PULL_DIMENSION = 320;
const FRICTION = 0.95;
const DRAG_START = 6;
const INTERACTIVE = 'input, textarea, select, [data-no-drag-scroll]';

export function createScroller(element, { onScroll, onPull } = {}) {
  const pull = createMotion({ p: 0 });
  const tracker = createVelocityTracker();
  let momentum = 0;
  let pointer = null;
  let touchStartY = null;
  let pullRaw = 0;

  pull.onUpdate(({ p }) => onPull?.(p));
  element.addEventListener('scroll', () => onScroll?.(element.scrollTop), { passive: true });

  function stopMomentum() {
    if (momentum) cancelAnimationFrame(momentum);
    momentum = 0;
  }

  function releasePull(velocity = 0) {
    pullRaw = 0;
    pull.to({ p: 0 }, { ...Motion.spring('rubber'), velocity: { p: velocity } });
  }

  function glide(velocity) {
    let v = velocity;
    let last = performance.now();
    function step(now) {
      const dt = Math.min(48, now - last);
      last = now;
      v *= FRICTION ** (dt / 16.67);
      const before = element.scrollTop;
      element.scrollTop = before - (v * dt) / 1000;
      const hitTop = element.scrollTop <= 0 && v > 0;
      if (hitTop && Math.abs(v) > 200) {
        momentum = 0;
        pull.to({ p: 0 }, { ...Motion.spring('rubber'), velocity: { p: v * 0.4 } });
        return;
      }
      if (Math.abs(v) < 12 || element.scrollTop === before) {
        momentum = 0;
        return;
      }
      momentum = requestAnimationFrame(step);
    }
    momentum = requestAnimationFrame(step);
  }

  element.addEventListener('wheel', stopMomentum, { passive: true });

  element.addEventListener('pointerdown', (event) => {
    stopMomentum();
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (event.target.closest(INTERACTIVE)) return;
    pointer = { id: event.pointerId, y: event.clientY, startY: event.clientY, active: false };
    tracker.reset(0, event.clientY);
    pull.stop();
    pullRaw = pull.get('p') > 0 ? inversePull(pull.get('p')) : 0;
  });

  function inversePull(p) {
    const ratio = Math.min(0.999, p / PULL_DIMENSION);
    return ((1 / (1 - ratio) - 1) * PULL_DIMENSION) / 0.55;
  }

  window.addEventListener('pointermove', (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const dy = event.clientY - pointer.y;
    if (!pointer.active) {
      if (Math.abs(event.clientY - pointer.startY) < DRAG_START) return;
      pointer.active = true;
      element.classList.add('is-drag-scrolling');
    }
    pointer.y = event.clientY;
    tracker.add(0, event.clientY);
    if (pullRaw > 0 || (element.scrollTop <= 0 && dy > 0)) {
      pullRaw = Math.max(0, pullRaw + dy);
      pull.set({ p: rubber(pullRaw, PULL_DIMENSION) });
      if (pullRaw > 0) return;
    }
    element.scrollTop -= dy;
  });

  function endPointer(event) {
    if (!pointer || event.pointerId !== pointer.id) return;
    const wasActive = pointer.active;
    pointer = null;
    element.classList.remove('is-drag-scrolling');
    if (!wasActive) return;
    const swallow = (clickEvent) => {
      clickEvent.preventDefault();
      clickEvent.stopPropagation();
    };
    element.addEventListener('click', swallow, { capture: true, once: true });
    window.setTimeout(() => element.removeEventListener('click', swallow, { capture: true }), 0);
    const { y: velocity } = tracker.get();
    if (pullRaw > 0 || pull.get('p') > 0) releasePull(-Math.abs(velocity) * 0.2);
    else glide(velocity);
  }

  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);

  element.addEventListener('touchstart', (event) => {
    stopMomentum();
    touchStartY = element.scrollTop <= 0 ? event.touches[0].clientY : null;
    tracker.reset(0, event.touches[0].clientY);
  }, { passive: true });

  element.addEventListener('touchmove', (event) => {
    if (touchStartY === null) return;
    const y = event.touches[0].clientY;
    tracker.add(0, y);
    const dy = y - touchStartY;
    if (dy > 0 && element.scrollTop <= 0) {
      event.preventDefault();
      pull.set({ p: rubber(dy, PULL_DIMENSION) });
    } else if (pull.get('p') > 0) {
      pull.set({ p: 0 });
    }
  }, { passive: false });

  element.addEventListener('touchend', () => {
    if (touchStartY === null) return;
    touchStartY = null;
    if (pull.get('p') > 0) releasePull();
  });

  return {
    element,
    get top() { return element.scrollTop; },
    toTop() {
      stopMomentum();
      element.scrollTo({ top: 0, behavior: Motion.reduced ? 'auto' : 'smooth' });
    },
  };
}
