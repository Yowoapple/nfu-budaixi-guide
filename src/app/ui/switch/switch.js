import { createDrag } from '../../core/drag.js';
import { Haptics } from '../../core/haptics.js';
import { createMotion } from '../../motion/animator.js';
import { clamp } from '../../motion/math.js';
import { Motion } from '../../motion/presets.js';

const TRAVEL = 20;

export function createSwitch(button, { value, onChange }) {
  const knob = document.createElement('span');
  knob.className = 'switch__knob';
  button.classList.add('switch');
  button.setAttribute('role', 'switch');
  button.append(knob);
  const motion = createMotion({ t: value ? 1 : 0, squash: 0 });
  let on = value;
  let dragStart = 0;

  motion.onUpdate(({ t, squash }) => {
    knob.style.transform = `translate3d(${t * TRAVEL}px, 0, 0) scale(${1 + squash * 0.18}, ${1 - squash * 0.06})`;
    button.style.setProperty('--switch-t', clamp(t, 0, 1).toFixed(3));
  });

  function set(next, notify = true) {
    on = next;
    button.setAttribute('aria-checked', String(on));
    motion.to({ t: on ? 1 : 0, squash: 0 }, { per: { t: Motion.spring('release'), squash: Motion.spring('focus') } });
    if (notify) {
      Haptics.select();
      onChange?.(on);
    }
  }

  createDrag(button, {
    axis: 'x',
    threshold: 3,
    onPress() {
      motion.to({ squash: 1 }, { per: { squash: Motion.spring('press') } });
      dragStart = motion.get('t');
    },
    onRelease({ cancelled }) {
      if (cancelled) return set(on, false);
      set(!on);
    },
    onMove({ dx }) {
      motion.set({ t: clamp(dragStart + dx / TRAVEL, -0.15, 1.15) });
    },
    onEnd({ velocity }) {
      const t = motion.get('t');
      const next = Math.abs(velocity.x) > 300 ? velocity.x > 0 : t > 0.5;
      if (next !== on) set(next);
      else set(on, false);
    },
  });

  button.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      set(!on);
    }
  });

  set(on, false);
  return { get value() { return on; }, set };
}
