import { Haptics } from '../../core/haptics.js';
import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';
import { createOdometer } from '../odometer/odometer.js';

const REPEAT_DELAY = 420;
const REPEAT_START = 160;
const REPEAT_MIN = 70;

export function createStepper(root, { min, max, value, unit, onChange }) {
  const minus = root.querySelector('[data-step="-1"]');
  const plus = root.querySelector('[data-step="1"]');
  const display = root.querySelector('[data-stepper-value]');
  const nudge = createMotion({ x: 0 });
  const odometer = createOdometer(display, { value: `${value} ${unit}` });
  let current = value;
  let repeatTimer = 0;

  nudge.onUpdate(({ x }) => {
    display.style.translate = x ? `${x}px 0` : '';
  });

  function paint() {
    odometer.set(`${current} ${unit}`);
    minus.setAttribute('aria-disabled', String(current <= min));
    plus.setAttribute('aria-disabled', String(current >= max));
  }

  function step(direction) {
    const next = current + direction;
    if (next < min || next > max) {
      Haptics.bump();
      nudge.to({ x: 0 }, { ...Motion.spring('release'), velocity: { x: direction * 420 } });
      return false;
    }
    current = next;
    Haptics.tick();
    paint();
    onChange?.(current);
    return true;
  }

  function stopRepeat() {
    window.clearTimeout(repeatTimer);
    repeatTimer = 0;
  }

  function startRepeat(direction) {
    let interval = REPEAT_START;
    const loop = () => {
      if (!step(direction)) return stopRepeat();
      interval = Math.max(REPEAT_MIN, interval * 0.82);
      repeatTimer = window.setTimeout(loop, interval);
    };
    repeatTimer = window.setTimeout(loop, REPEAT_DELAY);
  }

  [minus, plus].forEach((button) => {
    const direction = Number(button.dataset.step);
    button.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      step(direction);
      startRepeat(direction);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => button.addEventListener(type, stopRepeat));
    button.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        step(direction);
      }
    });
  });

  paint();

  return { get value() { return current; } };
}
