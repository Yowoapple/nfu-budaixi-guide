import { Haptics } from '../../core/haptics.js';
import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';

const LONG_PRESS_MS = 480;
const MOVE_TOLERANCE = 8;
const motions = new WeakMap();

function motionFor(element) {
  let motion = motions.get(element);
  if (!motion) {
    motion = createMotion({ s: 1 });
    motion.onUpdate(({ s }) => {
      element.style.scale = s === 1 ? '' : String(s);
    });
    motions.set(element, motion);
  }
  return motion;
}

function depthOf(element) {
  return Number(element.dataset.pressable) || 0.96;
}

export function pressElement(element) {
  motionFor(element).to({ s: depthOf(element) }, Motion.spring('press'));
}

export function releaseElement(element) {
  motionFor(element).to({ s: 1 }, Motion.spring('release'));
}

export function enablePressables(root) {
  root.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const element = event.target.closest('[data-pressable]');
    if (!element || element.disabled || element.getAttribute('aria-disabled') === 'true') return;
    const startX = event.clientX;
    const startY = event.clientY;
    let longTimer = 0;
    let fired = false;

    pressElement(element);

    if (element.hasAttribute('data-longpress')) {
      longTimer = window.setTimeout(() => {
        fired = true;
        Haptics.select();
        element.dispatchEvent(new CustomEvent('longpress', { bubbles: true }));
        motionFor(element).to({ s: 1.03 }, Motion.spring('release'));
      }, LONG_PRESS_MS);
    }

    function cleanup() {
      window.clearTimeout(longTimer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      releaseElement(element);
    }

    function onMove(moveEvent) {
      if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > MOVE_TOLERANCE) cleanup();
    }

    function onUp() {
      cleanup();
      if (fired) {
        const swallow = (clickEvent) => {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
        };
        element.addEventListener('click', swallow, { capture: true, once: true });
        window.setTimeout(() => element.removeEventListener('click', swallow, { capture: true }), 400);
      }
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}
