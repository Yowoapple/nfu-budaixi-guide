import { Haptics } from '../../core/haptics.js';
import { createLiquidTrack } from '../liquid/liquid-track.js';

export function createChoice(root, { options, value, onChange }) {
  const lens = document.createElement('span');
  lens.className = 'choice__lens';
  lens.setAttribute('aria-hidden', 'true');
  root.classList.add('choice');
  root.setAttribute('role', 'radiogroup');
  root.append(lens);

  const buttons = options.map((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice__option';
    button.dataset.value = option.value;
    button.dataset.pressable = '0.97';
    button.setAttribute('role', 'radio');
    option.lines.forEach((line, index) => {
      const span = document.createElement('span');
      span.className = index === 0 ? 'choice__line choice__line--main' : 'choice__line';
      span.textContent = line;
      button.append(span);
    });
    root.append(button);
    return button;
  });

  const track = createLiquidTrack(lens);
  let current = value ?? options[0]?.value;

  function slot(button) {
    return { a: button.offsetLeft, b: button.offsetLeft + button.offsetWidth };
  }

  function paint(animate) {
    buttons.forEach((button) => button.setAttribute('aria-checked', String(button.dataset.value === current)));
    const selected = buttons.find((button) => button.dataset.value === current);
    if (!selected) return;
    const { a, b } = slot(selected);
    if (animate) track.moveTo(a, b);
    else track.snap(a, b);
  }

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.value === current) return;
      current = button.dataset.value;
      Haptics.select();
      paint(true);
      onChange?.(current);
    });
  });

  return {
    get value() { return current; },
    layout() { paint(false); },
  };
}
