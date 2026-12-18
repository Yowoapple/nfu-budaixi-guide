import { createMotion } from '../motion/animator.js';
import { Motion } from '../motion/presets.js';
import { project } from './view-math.js';

export function createHotspots(layer, card, { onOpen, onFill } = {}) {
  const cardTitle = card.querySelector('[data-hotspot-title]');
  const cardText = card.querySelector('[data-hotspot-text]');
  const reveal = createMotion({ p: 0 });
  let pins = [];
  let openIndex = -1;
  let anchor = { x: 0, y: 0 };

  reveal.onUpdate(({ p }) => {
    card.style.opacity = String(Math.min(1, Math.max(0, p * 1.4)));
    card.style.transform = `translate3d(0, ${(1 - p) * 14}px, 0) scale(${0.86 + 0.14 * p})`;
    card.style.transformOrigin = `${anchor.x}px ${anchor.y}px`;
    card.classList.toggle('is-open', p > 0.5);
    card.style.visibility = p < 0.01 ? 'hidden' : 'visible';
  });

  function close() {
    openIndex = -1;
    pins.forEach(({ element }) => element.classList.remove('is-selected'));
    reveal.to({ p: 0 }, Motion.spring('sheetClose'));
  }

  function open(index) {
    const spot = pins[index];
    if (!spot) return;
    openIndex = index;
    pins.forEach(({ element }, i) => element.classList.toggle('is-selected', i === index));
    cardTitle.textContent = spot.data.title;
    cardText.textContent = spot.data.text;
    onFill?.(spot.data);
    const pinRect = spot.element.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    anchor = { x: pinRect.left + pinRect.width / 2 - cardRect.left, y: pinRect.top - cardRect.top };
    reveal.to({ p: 1 }, Motion.spring('soft'));
    onOpen?.(spot.data);
  }

  return {
    set(list) {
      layer.textContent = '';
      close();
      pins = list.map((data, index) => {
        const element = document.createElement('button');
        element.type = 'button';
        element.className = 'pano-pin';
        element.setAttribute('aria-label', data.title);
        element.innerHTML = '<span class="pano-pin__ring"></span><span class="pano-pin__dot"></span>';
        element.addEventListener('pointerdown', (event) => event.stopPropagation());
        element.addEventListener('click', (event) => {
          event.stopPropagation();
          if (openIndex === index) close();
          else open(index);
        });
        layer.append(element);
        return { data, element };
      });
    },
    update(view) {
      const width = layer.clientWidth;
      const height = layer.clientHeight;
      pins.forEach(({ data, element }) => {
        const point = project(data, view, width, height);
        if (!point) {
          element.style.visibility = 'hidden';
          return;
        }
        element.style.visibility = 'visible';
        element.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
      });
    },
    close,
    get isOpen() { return openIndex >= 0; },
  };
}
