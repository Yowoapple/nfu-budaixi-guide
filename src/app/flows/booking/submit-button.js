import { createMotion } from '../../motion/animator.js';
import { lerp } from '../../motion/math.js';
import { Motion } from '../../motion/presets.js';

export function createSubmitButton(button) {
  const label = button.querySelector('.submit__label');
  const ring = button.querySelector('.submit__ring');
  const check = button.querySelector('.submit__check');
  const motion = createMotion({ k: 0, check: 0 });
  let fullWidth = 0;

  motion.onUpdate(({ k, check: c }) => {
    const height = button.offsetHeight;
    button.style.width = k > 0.001 ? `${lerp(fullWidth, height, Math.min(1, k))}px` : '';
    label.style.opacity = String(Math.max(0, 1 - k * 2.2));
    ring.style.opacity = String(Math.max(0, Math.min(1, (k - 0.5) * 2)) * (1 - c));
    check.style.strokeDashoffset = String(1 - c);
  });

  return {
    async busy() {
      fullWidth = button.offsetWidth;
      button.classList.add('is-busy');
      button.setAttribute('aria-busy', 'true');
      return motion.to({ k: 1 }, Motion.spring('settle'));
    },
    async done() {
      button.classList.remove('is-busy');
      return motion.to({ check: 1 }, { response: 0.24, damping: 1 });
    },
    reset() {
      button.classList.remove('is-busy');
      button.removeAttribute('aria-busy');
      motion.set({ k: 0, check: 0 });
    },
  };
}
