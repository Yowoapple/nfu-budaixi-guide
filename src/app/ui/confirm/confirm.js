import { Haptics } from '../../core/haptics.js';
import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';

export function createConfirm(root, { label, confirmLabel, keepLabel, onConfirm }) {
  root.classList.add('confirm');
  root.innerHTML = '<button class="confirm__keep button button--quiet" type="button" data-pressable></button><button class="confirm__main button" type="button" data-pressable></button>';
  const keep = root.querySelector('.confirm__keep');
  const main = root.querySelector('.confirm__main');
  keep.textContent = keepLabel;
  main.textContent = label;
  const motion = createMotion({ p: 0 });
  let armed = false;

  motion.onUpdate(({ p }) => {
    root.style.setProperty('--confirm-p', Math.max(0, p).toFixed(4));
    keep.style.visibility = p < 0.01 ? 'hidden' : 'visible';
  });

  function arm(on) {
    armed = on;
    main.textContent = on ? confirmLabel : label;
    root.classList.toggle('is-armed', on);
    motion.to({ p: on ? 1 : 0 }, Motion.spring(on ? 'soft' : 'settle'));
    if (on) Haptics.bump();
  }

  main.addEventListener('click', () => {
    if (armed) {
      arm(false);
      onConfirm?.();
    } else {
      arm(true);
    }
  });
  keep.addEventListener('click', () => arm(false));
  motion.set({ p: 0 });

  return { reset: () => arm(false) };
}
