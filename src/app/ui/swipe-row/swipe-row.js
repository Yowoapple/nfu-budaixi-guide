import { createDrag } from '../../core/drag.js';
import { Haptics } from '../../core/haptics.js';
import { createMotion } from '../../motion/animator.js';
import { rubber } from '../../motion/math.js';
import { Motion } from '../../motion/presets.js';

const REVEAL = 112;
const COMMIT_SHARE = 0.5;

export function createSwipeRow(row, { content, action, onCommit }) {
  const motion = createMotion({ x: 0, h: 1 });
  let armed = false;
  let open = false;
  let from = 0;

  motion.onUpdate(({ x, h }) => {
    content.style.transform = x ? `translate3d(${x}px, 0, 0)` : '';
    const width = row.offsetWidth || 1;
    const reveal = Math.min(1, -x / REVEAL);
    action.style.opacity = String(Math.max(0, reveal));
    action.style.setProperty('--swipe-stretch', `${Math.max(REVEAL, -x)}px`);
    row.classList.toggle('is-armed', -x > width * COMMIT_SHARE);
    if (h < 1) {
      row.style.height = `${h * row.dataset.fullHeight}px`;
      row.style.marginBottom = `${(h - 1) * 12}px`;
      row.style.opacity = String(Math.max(0, h));
    }
  });

  function settle(target, velocity = 0) {
    open = target !== 0;
    return motion.to({ x: target }, { per: { x: Motion.spring(target === 0 ? 'release' : 'soft') }, velocity: { x: velocity } });
  }

  async function commit(velocity = 0) {
    Haptics.success();
    row.dataset.fullHeight = String(row.offsetHeight);
    await motion.to({ x: -(row.offsetWidth + 40) }, { per: { x: { response: 0.28, damping: 1 } }, velocity: { x: velocity } });
    await motion.to({ h: 0 }, { per: { h: { response: 0.38, damping: 0.86 } } });
    onCommit?.();
  }

  createDrag(content, {
    axis: 'x',
    onStart() {
      motion.stop();
      from = motion.get('x');
    },
    onMove({ dx }) {
      const x = from + dx;
      motion.set({ x: x > 0 ? rubber(x, 80) : x });
      const isArmed = -x > row.offsetWidth * COMMIT_SHARE;
      if (isArmed !== armed) {
        armed = isArmed;
        Haptics.tick();
      }
    },
    onEnd({ velocity }) {
      const x = motion.get('x');
      armed = false;
      if (-x > row.offsetWidth * COMMIT_SHARE || velocity.x < -1400) return commit(velocity.x);
      if (-x > REVEAL * 0.5 || velocity.x < -400) return settle(-REVEAL, velocity.x);
      return settle(0, velocity.x);
    },
  });

  action.addEventListener('click', () => commit());

  return {
    close() {
      if (open) settle(0);
    },
    get open() { return open; },
  };
}
