import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';

const DIGITS = '0123456789';
const REST = 0.0005;

function shapeOf(text) {
  return text.replace(/\d/g, '0');
}

function digitsOf(text) {
  return Array.from(text).filter((char) => /\d/.test(char)).map(Number);
}

export function createOdometer(element, { value = '' } = {}) {
  let columns = [];
  let shape = '';
  let current = '';

  element.classList.add('odo');

  function paint(entry, d) {
    if (Math.abs(d - entry.digit) < REST) {
      if (!entry.column.classList.contains('is-rest')) {
        entry.still.textContent = String(entry.digit);
        entry.strip.style.transform = '';
        entry.column.classList.add('is-rest');
      }
      return;
    }
    entry.column.classList.remove('is-rest');
    entry.strip.style.transform = `translate3d(0, ${-d * 1.1}em, 0)`;
  }

  function build(text, startDigits) {
    element.textContent = '';
    columns = [];
    let digitIndex = 0;
    Array.from(text).forEach((char) => {
      if (!/\d/.test(char)) {
        const sep = document.createElement('span');
        sep.className = 'odo__sep';
        sep.textContent = char;
        sep.setAttribute('aria-hidden', 'true');
        element.appendChild(sep);
        return;
      }
      const column = document.createElement('span');
      column.className = 'odo__col';
      column.setAttribute('aria-hidden', 'true');
      const strip = document.createElement('span');
      strip.className = 'odo__strip';
      Array.from(DIGITS).forEach((digit) => {
        const cell = document.createElement('span');
        cell.className = 'odo__cell';
        cell.textContent = digit;
        strip.appendChild(cell);
      });
      const still = document.createElement('span');
      still.className = 'odo__still';
      column.append(strip, still);
      element.appendChild(column);
      const start = startDigits ? startDigits[digitIndex] ?? 0 : Number(char);
      const entry = { digit: Number(char), column, strip, still, motion: createMotion({ d: start }, { response: 0.6, damping: 0.86, restDelta: 0.001 }) };
      entry.motion.onUpdate(({ d }) => paint(entry, d));
      paint(entry, start);
      columns.push(entry);
      digitIndex += 1;
    });
    shape = shapeOf(text);
  }

  function set(text) {
    if (text === current) return;
    element.setAttribute('aria-label', text);
    if (shapeOf(text) !== shape) {
      const previous = digitsOf(current);
      const target = digitsOf(text);
      const offset = target.length - previous.length;
      build(text, target.map((_, i) => (i - offset >= 0 ? previous[i - offset] ?? 0 : 0)));
    }
    const digits = digitsOf(text);
    const count = columns.length;
    columns.forEach((entry, i) => {
      entry.digit = digits[i];
      paint(entry, entry.motion.get('d'));
      const spring = Motion.reduced ? Motion.spring('focus') : { response: 0.5 + (count - i) * 0.06, damping: 0.68 };
      entry.motion.to({ d: digits[i] }, spring);
    });
    current = text;
  }

  build(value);
  current = value;
  element.setAttribute('aria-label', value);
  element.setAttribute('role', 'text');

  return { set, get value() { return current; } };
}
