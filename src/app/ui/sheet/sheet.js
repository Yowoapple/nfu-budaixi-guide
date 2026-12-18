import { goBack, pushBack } from '../../core/back-stack.js';
import { createDrag } from '../../core/drag.js';
import { createMotion } from '../../motion/animator.js';
import { clamp, rubber } from '../../motion/math.js';
import { Motion } from '../../motion/presets.js';
import { clipPathOf, insetsBetween, morphFrame } from './sheet-geometry.js';

const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 700;

export function createSheet(layer) {
  const backdrop = layer.querySelector('[data-sheet-backdrop]');
  const sheet = layer.querySelector('[data-sheet]');
  const ghost = layer.querySelector('[data-sheet-ghost]');
  const ghostLabel = layer.querySelector('[data-sheet-ghost-label]');
  const contentHost = layer.querySelector('[data-sheet-content]');
  const motion = createMotion({ p: 0, y: 0 });

  let source = null;
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  let sourceRadius = 999;
  let sheetRadius = 32;
  let isOpen = false;
  let locked = false;
  let onClosed = null;
  let backPushed = false;

  function measure() {
    const sheetRect = sheet.getBoundingClientRect();
    const sourceRect = source.getBoundingClientRect();
    insets = insetsBetween(sourceRect, { top: sheetRect.top - motion.get('y'), right: sheetRect.right, bottom: sheetRect.bottom - motion.get('y'), left: sheetRect.left });
    sourceRadius = Math.min(sourceRect.height / 2, Number.parseFloat(getComputedStyle(source).borderTopLeftRadius) || sourceRect.height / 2);
    sheetRadius = Number.parseFloat(getComputedStyle(sheet).getPropertyValue('--sheet-radius')) || 32;
  }

  motion.onUpdate(({ p, y }) => {
    const frame = morphFrame(insets, sourceRadius, sheetRadius, clamp(p, 0, 1.2));
    sheet.style.clipPath = clipPathOf(frame);
    sheet.style.transform = `translate3d(0, ${y}px, 0)`;
    ghost.style.inset = `${frame.top}px ${frame.right}px ${frame.bottom}px ${frame.left}px`;
    ghost.style.borderRadius = `${frame.radius}px`;
    ghost.style.opacity = String(clamp(1 - p * 2.4, 0, 1));
    contentHost.style.opacity = String(clamp((p - 0.15) * 1.6, 0, 1));
    backdrop.style.opacity = String(clamp(p, 0, 1) * 0.5 * (1 - clamp(y / 600, 0, 1)));
    if (source) source.style.visibility = p > 0.002 ? 'hidden' : '';
    layer.classList.toggle('is-active', p > 0.002);
  });

  function settleOpen(velocity = 0) {
    isOpen = true;
    layer.classList.add('is-open');
    motion.to({ p: 1, y: 0 }, { per: { p: Motion.spring('sheet'), y: Motion.spring('soft') }, velocity: { y: velocity } });
  }

  function settleClosed(velocity = 0) {
    isOpen = false;
    layer.classList.remove('is-open');
    measure();
    motion.to({ p: 0, y: 0 }, { per: { p: Motion.spring('sheetClose'), y: Motion.spring('sheetClose') }, velocity: { y: velocity } }).then((done) => {
      if (!done) return;
      if (source) source.style.visibility = '';
      contentHost.textContent = '';
      layer.hidden = true;
      const callback = onClosed;
      onClosed = null;
      callback?.();
    });
  }

  function requestClose() {
    if (locked || !isOpen) return;
    if (backPushed) {
      goBack();
    } else {
      settleClosed();
    }
  }

  function onBack() {
    backPushed = false;
    if (locked) {
      pushBack(onBack);
      backPushed = true;
      return;
    }
    settleClosed();
  }

  backdrop.addEventListener('click', requestClose);
  sheet.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') requestClose();
  });

  sheet.addEventListener('pointerdown', () => {
    if (!isOpen && motion.get('p') > 0.02 && !locked) {
      settleOpen();
      pushBack(onBack);
      backPushed = true;
    }
  });

  createDrag(sheet, {
    axis: 'y',
    accept: (event) => isOpen && !locked && !event.target.closest('input, textarea, [data-no-sheet-drag]'),
    onStart() {
      motion.stop();
    },
    onMove({ dy }) {
      motion.set({ y: dy > 0 ? dy : rubber(dy, 140), p: 1 });
    },
    onEnd({ dy, velocity }) {
      if (dy > CLOSE_DISTANCE || velocity.y > CLOSE_VELOCITY) {
        requestClose();
      } else {
        motion.to({ y: 0 }, { per: { y: Motion.spring('release') }, velocity: { y: velocity.y } });
      }
    },
  });

  return {
    get isOpen() { return isOpen; },
    open({ from, label, content, closed, elevated = false, ghost: showGhost = true }) {
      source = from;
      layer.classList.toggle('is-elevated', elevated);
      ghost.hidden = !showGhost;
      onClosed = closed || null;
      ghostLabel.textContent = label || '';
      if (content) {
        contentHost.textContent = '';
        contentHost.append(content);
      }
      layer.hidden = false;
      if (motion.get('p') < 0.002) motion.set({ p: 0, y: 0 });
      measure();
      settleOpen();
      pushBack(onBack);
      backPushed = true;
      window.requestAnimationFrame(() => sheet.focus({ preventScroll: true }));
    },
    close: requestClose,
    lock(on) {
      locked = on;
    },
    replaceSource(element) {
      source = element;
    },
  };
}
