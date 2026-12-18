import { createDrag } from '../core/drag.js';
import { createMotion } from '../motion/animator.js';
import { clamp, projectRelease, rubber } from '../motion/math.js';
import { Motion } from '../motion/presets.js';

const HOLD_MS = 1500;
const RETRY_MS = 900;
const LIFT_SHARE = 0.32;
const MAX_RADIUS = 44;

function waitForImages(root) {
  const images = [...root.querySelectorAll('img')];
  return Promise.all(images.map((image) => (image.decode ? image.decode().catch(() => {}) : Promise.resolve())));
}

export function createSplash(root, { onProgress, onLifted } = {}) {
  const art = root.querySelector('.splash__art');
  const curtain = createMotion({ y: 0 });
  let holdTimer = 0;
  let ticket = 0;
  let lifted = false;
  let dragFrom = 0;

  function height() {
    return root.offsetHeight || window.innerHeight;
  }

  curtain.onUpdate(({ y }) => {
    const h = height();
    const p = clamp(-y / h, 0, 1);
    root.style.transform = y ? `translate3d(0, ${y}px, 0)` : '';
    root.style.borderBottomLeftRadius = `${MAX_RADIUS * clamp(p * 4, 0, 1)}px`;
    root.style.borderBottomRightRadius = root.style.borderBottomLeftRadius;
    root.style.setProperty('--curtain', p.toFixed(4));
    art.style.transform = y < 0 ? `translate3d(0, ${-y * 0.32}px, 0)` : '';
    onProgress?.(p);
  });

  function schedule(ms) {
    window.clearTimeout(holdTimer);
    holdTimer = window.setTimeout(() => lift(), ms);
  }

  function lift(velocity = 0) {
    window.clearTimeout(holdTimer);
    const run = ticket;
    curtain.to({ y: -height() }, { per: { y: Motion.spring('curtain') }, velocity: { y: velocity } }).then((done) => {
      if (!done || run !== ticket) return;
      lifted = true;
      root.hidden = true;
      onLifted?.();
    });
  }

  function drop(velocity = 0) {
    curtain.to({ y: 0 }, { per: { y: Motion.spring('release') }, velocity: { y: velocity } });
    schedule(RETRY_MS);
  }

  createDrag(root, {
    axis: 'y',
    onPress() {
      window.clearTimeout(holdTimer);
      curtain.stop();
      dragFrom = curtain.get('y');
    },
    onRelease({ cancelled }) {
      if (cancelled) return drop();
      lift();
    },
    onMove({ dy }) {
      const y = dragFrom + dy;
      curtain.set({ y: y > 0 ? rubber(y, 200) : y });
    },
    onEnd({ velocity }) {
      const y = curtain.get('y');
      const projected = y + projectRelease(velocity.y, 0.99);
      if (projected < -height() * LIFT_SHARE || velocity.y < -600) lift(velocity.y);
      else drop(velocity.y);
    },
  });

  return {
    get lifted() { return lifted; },
    get progress() {
      return clamp(-curtain.get('y') / height(), 0, 1);
    },
    async play() {
      ticket += 1;
      const run = ticket;
      lifted = false;
      window.clearTimeout(holdTimer);
      root.hidden = false;
      curtain.set({ y: 0 });
      root.dataset.state = 'idle';
      void root.offsetWidth;
      await waitForImages(root);
      if (run !== ticket) return;
      window.requestAnimationFrame(() => {
        if (run === ticket) root.dataset.state = 'shown';
      });
      schedule(HOLD_MS);
    },
  };
}
