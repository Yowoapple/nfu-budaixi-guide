import { goBack, pushBack } from '../core/back-stack.js';
import { createMotion } from '../motion/animator.js';
import { Motion } from '../motion/presets.js';
import { setStatusSurface } from '../system-bar.js';
import { createPlayerControls } from './player-controls.js';
import { frameAt, landscapeFrame, mediaBox, playerFade, rectFrame } from './player-geometry.js';

const FILM = `${import.meta.env.BASE_URL}media/promo.mp4`;

function snapshot(canvas, video) {
  if (!video || video.readyState < 2 || !video.videoWidth) return false;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
  return true;
}

export function createPlayer(root, { onClosed } = {}) {
  const frameEl = root.querySelector('[data-player-frame]');
  const video = root.querySelector('[data-player-video]');
  const still = root.querySelector('[data-player-still]');
  const reveal = createMotion({ p: 0 });
  const fade = createMotion({ s: 1 });
  let from = null;
  let to = null;
  let current = null;
  let source = null;
  let sourceVideo = null;
  let isOpen = false;
  let closing = false;
  let backPushed = false;
  let restore = null;
  let hold = null;
  let hasStill = false;

  const controls = createPlayerControls(root, video, { angle: () => (to ? to.angle : 0) });

  function ratio() {
    return video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 16 / 9;
  }

  function place(element, box) {
    Object.assign(element.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  }

  function paint() {
    if (!from || !to) return;
    const p = reveal.get('p');
    current = frameAt(from, to, p);
    Object.assign(frameEl.style, {
      width: `${current.w}px`,
      height: `${current.h}px`,
      transform: `translate3d(${current.cx - current.w / 2}px, ${current.cy - current.h / 2}px, 0) rotate(${current.angle}deg)`,
      opacity: playerFade.frame(p).toFixed(3),
    });
    const box = mediaBox(current, ratio(), p);
    place(video, box);
    place(still, box);
    const stillOpacity = closing ? playerFade.still(p) : fade.get('s');
    still.style.opacity = hasStill ? stillOpacity.toFixed(3) : '0';
    root.style.setProperty('--player-backdrop', playerFade.backdrop(p).toFixed(3));
    root.style.setProperty('--player-ui', playerFade.ui(p).toFixed(3));
  }

  reveal.onUpdate(paint);
  fade.onUpdate(paint);

  video.addEventListener('playing', () => {
    if (isOpen && !closing) fade.to({ s: 0 }, Motion.spring('soft'));
  });

  function measure() {
    const box = root.getBoundingClientRect();
    const rect = source.getBoundingClientRect();
    from = rectFrame({ left: rect.left - box.left, top: rect.top - box.top, width: rect.width, height: rect.height });
    to = landscapeFrame(box.width, box.height);
  }

  function settleClosed() {
    if (!isOpen) return;
    isOpen = false;
    closing = true;
    controls.stop();
    measure();
    hasStill = snapshot(still, sourceVideo);
    reveal.to({ p: 0 }, Motion.spring('sheetClose')).then((done) => {
      if (!done) return;
      root.hidden = true;
      closing = false;
      hold?.(false);
      restore?.();
      onClosed?.();
    });
  }

  function requestClose() {
    if (!isOpen) return;
    if (backPushed) goBack();
    else settleClosed();
  }

  root.querySelector('[data-player-close]').addEventListener('click', requestClose);
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') requestClose();
  });
  window.addEventListener('resize', () => {
    if (!isOpen || !source) return;
    measure();
    paint();
  });

  return {
    open(trigger, heroVideo, options = {}) {
      if (isOpen) return;
      source = trigger;
      sourceVideo = heroVideo;
      restore = options.restore || null;
      hold = options.hold || null;
      const resumed = closing;
      closing = false;
      isOpen = true;
      if (!video.getAttribute('src')) video.src = FILM;
      controls.reset();
      controls.play();
      hasStill = snapshot(still, heroVideo);
      fade.set({ s: 1 });
      root.hidden = false;
      measure();
      hold?.(true);
      setStatusSurface('dark');
      if (!resumed) reveal.set({ p: 0 });
      reveal.to({ p: 1 }, Motion.spring('sheet'));
      controls.wake();
      pushBack(() => {
        backPushed = false;
        settleClosed();
      });
      backPushed = true;
      root.focus?.({ preventScroll: true });
    },
    close: requestClose,
  };
}
