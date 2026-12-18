import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';

export function createLiquidTrack(lens, { onPaint } = {}) {
  const motion = createMotion({ a: 0, b: 0, lift: 0 });

  motion.onUpdate(({ a, b, lift }) => {
    const width = Math.max(0, b - a);
    lens.style.transform = `translate3d(${a}px, 0, 0) scale(${1 + lift * 0.06}, ${1 + lift * 0.1})`;
    lens.style.width = `${width}px`;
    onPaint?.({ a, b, width, lift });
  });

  function springsFor(nextA) {
    const movingRight = nextA > motion.get('a');
    const lead = Motion.spring('lead');
    const trail = Motion.spring('trail');
    return movingRight ? { a: trail, b: lead } : { a: lead, b: trail };
  }

  return {
    snap(a, b) {
      motion.set({ a, b });
    },
    moveTo(a, b, velocity) {
      return motion.to({ a, b }, { per: springsFor(a), velocity: velocity ? { a: velocity, b: velocity } : undefined });
    },
    follow(a, b) {
      const lead = Motion.spring('lead');
      return motion.to({ a, b }, { per: { a: lead, b: lead } });
    },
    lift(on) {
      return motion.to({ lift: on ? 1 : 0 }, { per: { lift: Motion.spring(on ? 'press' : 'release') } });
    },
    get edges() {
      return { a: motion.get('a'), b: motion.get('b') };
    },
  };
}
