import { createDrag } from '../../core/drag.js';
import { Haptics } from '../../core/haptics.js';
import { createMotion } from '../../motion/animator.js';
import { clamp, projectRelease, rubberClamp } from '../../motion/math.js';
import { Motion } from '../../motion/presets.js';

export function createPager(viewport, track, { gap = 12, onChange, dots } = {}) {
  const motion = createMotion({ x: 0 });
  let index = 0;
  let from = 0;

  function pages() {
    return [...track.children];
  }

  function step() {
    const first = pages()[0];
    return first ? first.offsetWidth + gap : viewport.offsetWidth;
  }

  function maxIndex() {
    return Math.max(0, pages().length - 1);
  }

  function paintDots() {
    if (!dots) return;
    [...dots.children].forEach((dot, i) => dot.classList.toggle('is-current', i === index));
  }

  motion.onUpdate(({ x }) => {
    track.style.transform = `translate3d(${x}px, 0, 0)`;
    const s = step();
    pages().forEach((page, i) => {
      const distance = Math.min(1, Math.abs(i * s + x) / s);
      page.style.setProperty('--page-focus', (1 - distance).toFixed(3));
    });
  });

  function go(next, velocity = 0, silent = false) {
    const target = clamp(next, 0, maxIndex());
    const changed = target !== index;
    index = target;
    paintDots();
    motion.to({ x: -index * step() }, { per: { x: Motion.spring('soft') }, velocity: { x: velocity } });
    if (changed && !silent) {
      Haptics.tick();
      onChange?.(index);
    }
  }

  createDrag(viewport, {
    axis: 'x',
    onStart() {
      motion.stop();
      from = motion.get('x');
    },
    onMove({ dx }) {
      const min = -maxIndex() * step();
      motion.set({ x: rubberClamp(from + dx, min, 0, viewport.offsetWidth * 0.5) });
    },
    onEnd({ velocity }) {
      const projected = motion.get('x') + projectRelease(velocity.x, 0.992);
      const nearest = Math.round(-projected / step());
      go(clamp(nearest, index - 1, index + 1), velocity.x);
    },
  });

  viewport.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') go(index + 1);
    if (event.key === 'ArrowLeft') go(index - 1);
  });

  if (dots) {
    dots.textContent = '';
    pages().forEach((_, i) => {
      const dot = document.createElement('span');
      dot.className = 'pager__dot';
      dot.setAttribute('aria-hidden', 'true');
      if (i === 0) dot.classList.add('is-current');
      dots.append(dot);
    });
  }

  window.addEventListener('resize', () => motion.set({ x: -index * step() }));

  return {
    get index() { return index; },
    go,
    jump(next) {
      index = clamp(next, 0, maxIndex());
      paintDots();
      motion.set({ x: -index * step() });
    },
  };
}
