import { createDrag } from '../../core/drag.js';
import { Haptics } from '../../core/haptics.js';
import { createGlassLens } from '../../fx/glass-lens.js';
import { createMotion } from '../../motion/animator.js';
import { clamp } from '../../motion/math.js';
import { Motion } from '../../motion/presets.js';
import { createLiquidTrack } from '../liquid/liquid-track.js';

const LENS_INSET = 4;

export function createTabBar(root, { onSelect }) {
  const body = root.querySelector('[data-tab-body]');
  const lens = root.querySelector('[data-tab-lens]');
  const items = [...root.querySelectorAll('[data-tab]')];
  const track = createLiquidTrack(lens);
  const chrome = createMotion({ compact: 0, reveal: 1 });
  let current = items[0].dataset.tab;
  let pressedIndex = -1;

  createGlassLens(lens, {
    variable: '--lens-tabbar',
    measure: () => ({ w: lens.offsetWidth, h: lens.offsetHeight, r: lens.offsetHeight / 2 }),
  });

  chrome.onUpdate(({ compact, reveal }) => {
    root.style.setProperty('--tab-compact', compact.toFixed(4));
    root.style.transform = `translate3d(-50%, ${(1 - reveal) * 120}px, 0) scale(${1 - compact * 0.1})`;
  });

  function slotOf(index) {
    const item = items[index];
    return { a: item.offsetLeft + LENS_INSET, b: item.offsetLeft + item.offsetWidth - LENS_INSET };
  }

  function indexOf(name) {
    return Math.max(0, items.findIndex((item) => item.dataset.tab === name));
  }

  function nearest(x) {
    let best = 0;
    let distance = Infinity;
    items.forEach((item, index) => {
      const center = item.offsetLeft + item.offsetWidth / 2;
      if (Math.abs(center - x) < distance) {
        distance = Math.abs(center - x);
        best = index;
      }
    });
    return best;
  }

  function mark(name) {
    items.forEach((item) => {
      if (item.dataset.tab === name) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
  }

  function select(name, { silent = false } = {}) {
    const index = indexOf(name);
    const slot = slotOf(index);
    track.moveTo(slot.a, slot.b);
    if (name === current) return;
    current = name;
    mark(name);
    Haptics.select();
    if (!silent) onSelect(name);
  }

  function localX(clientX) {
    return clientX - body.getBoundingClientRect().left;
  }

  createDrag(body, {
    axis: 'x',
    threshold: 4,
    onPress(event) {
      pressedIndex = nearest(localX(event.clientX));
      track.lift(true);
    },
    onRelease({ cancelled, event }) {
      track.lift(false);
      if (cancelled) return select(current, { silent: true });
      select(items[nearest(localX(event.clientX))].dataset.tab);
    },
    onStart() {
      root.classList.add('is-scrubbing');
    },
    onMove({ x }) {
      const half = (items[0].offsetWidth - LENS_INSET * 2) / 2;
      const center = clamp(localX(x), half + LENS_INSET, body.offsetWidth - half - LENS_INSET);
      track.follow(center - half, center + half);
      const index = nearest(center);
      if (index !== pressedIndex) {
        pressedIndex = index;
        Haptics.tick();
        items.forEach((item, i) => item.classList.toggle('is-hover', i === index));
      }
    },
    onEnd({ event }) {
      root.classList.remove('is-scrubbing');
      items.forEach((item) => item.classList.remove('is-hover'));
      track.lift(false);
      select(items[nearest(localX(event.clientX))].dataset.tab);
    },
  });

  items.forEach((item) => {
    item.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        select(item.dataset.tab);
      }
    });
  });

  window.addEventListener('resize', () => {
    const slot = slotOf(indexOf(current));
    track.snap(slot.a, slot.b);
  });

  const first = slotOf(0);
  track.snap(first.a, first.b);

  return {
    get current() { return current; },
    select,
    setCompact(on) {
      chrome.to({ compact: on ? 1 : 0 }, { per: { compact: Motion.spring(on ? 'settle' : 'release') } });
    },
    setReveal(value, immediate = false) {
      if (immediate) chrome.set({ reveal: value });
      else chrome.to({ reveal: value }, { per: { reveal: Motion.spring('soft') } });
    },
  };
}
