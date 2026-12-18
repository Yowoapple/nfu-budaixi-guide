import { clamp } from '../motion/math.js';

export const coverFade = {
  root(p) {
    return clamp(p / 0.12, 0, 1);
  },
  image(p) {
    return 1 - clamp((p - 0.12) / 0.5, 0, 1);
  },
};
