import { Haptics } from '../../core/haptics.js';
import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';

const HOLD_MS = 560;

export function attachPress(button, plate, complete, lifted) {
  const motion = createMotion({ depth: 0, lift: 0 });
  let owner = null;
  let timer = 0;
  let imprinting = false;

  motion.onUpdate(({ depth, lift }) => {
    const down = Math.min(1, Math.max(0, depth));
    const travel = (depth - 1) * 24 - lift * 105;
    button.style.transform = `translate3d(0, ${travel}px, 0) scale(${1 - down * 0.09})`;
    button.style.opacity = String(Math.max(0, 1 - lift * 1.4));
    button.style.setProperty('--height', String(1 - down));
    plate.style.setProperty('--pressure', String(down));
  });

  function reset() {
    window.clearTimeout(timer);
    owner = null;
    imprinting = false;
    motion.set({ depth: 0, lift: 0 });
  }

  function cancel() {
    if (owner === null) return;
    window.clearTimeout(timer);
    owner = null;
    motion.to({ depth: 0 }, Motion.spring('release'));
  }

  function commit() {
    if (owner === null || document.hidden || !button.isConnected || button.hidden) return cancel();
    owner = null;
    imprinting = true;
    Haptics.stamp();
    motion.set({ depth: 1 });
    complete();
    motion.to({ lift: 1 }, Motion.spring('release')).then((finished) => {
      if (!finished || !imprinting) return;
      imprinting = false;
      button.hidden = true;
      lifted?.();
    });
  }

  button.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (owner !== null || imprinting || button.hidden) return;
    event.preventDefault();
    try {
      button.setPointerCapture(event.pointerId);
    } catch {}
    owner = event.pointerId;
    Haptics.tick();
    motion.to({ depth: 1 }, { response: 0.56, damping: 1 });
    timer = window.setTimeout(commit, HOLD_MS);
  });

  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => {
    button.addEventListener(name, (event) => {
      if (event.pointerId === owner) cancel();
    });
  });

  button.addEventListener('pointermove', (event) => {
    if (event.pointerId !== owner) return;
    const box = plate.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) cancel();
  });

  button.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('visibilitychange', cancel);
  reset();
  return reset;
}
