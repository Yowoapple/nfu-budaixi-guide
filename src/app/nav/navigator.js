import { goBack, pushBack } from '../core/back-stack.js';
import { createDrag } from '../core/drag.js';
import { Haptics } from '../core/haptics.js';
import { createMotion } from '../motion/animator.js';
import { clamp } from '../motion/math.js';
import { Motion } from '../motion/presets.js';
import { contentReveal, crossfadeClone, crossfadeSource, heroFrame, underlayShift } from './page-motion.js';

const EDGE = 28;
const BACK_SHARE = 0.35;
const BACK_VELOCITY = 600;

function rectIn(element, host) {
  const a = element.getBoundingClientRect();
  const b = host.getBoundingClientRect();
  return { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height, radius: Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0 };
}

export function createNavigator(screen, base, { onChange } = {}) {
  const host = document.createElement('div');
  host.className = 'pages';
  screen.append(host);
  const stack = [];

  const baseLayers = Array.isArray(base) ? base : [base];

  function underlay(index) {
    return index <= 0 ? baseLayers : [stack[index - 1].page.element];
  }

  function shiftLayers(layers, shift, visible) {
    layers.forEach((layer) => {
      layer.style.translate = Math.abs(shift) < 0.5 ? '' : `${shift}px 0`;
      layer.style.filter = visible > 0.01 ? `brightness(${1 - visible * 0.14})` : '';
    });
  }

  function paint(entry) {
    const { p, x } = entry.motion.values;
    const width = host.clientWidth || 1;
    const element = entry.page.element;
    const index = stack.indexOf(entry);
    const below = underlay(index);
    const slide = x / width;
    const visible = entry.mode === 'hero' ? clamp(p, 0, 1) : 1 - clamp(1 - p + slide, 0, 1);
    if (entry.mode === 'hero' && entry.clone) {
      element.style.transform = x ? `translate3d(${x}px, 0, 0)` : '';
      element.style.setProperty('--page-bg', clamp(p * 1.4, 0, 1).toFixed(3));
      element.style.setProperty('--page-content', contentReveal(p).toFixed(3));
      const frame = heroFrame(entry.from, entry.to, p);
      Object.assign(entry.clone.style, { left: `${frame.left + x}px`, top: `${frame.top}px`, width: `${frame.width}px`, height: `${frame.height}px`, borderRadius: `${frame.radius}px` });
      if (entry.closing) {
        entry.clone.style.opacity = crossfadeClone(p).toFixed(3);
        if (entry.source) entry.source.style.opacity = crossfadeSource(p).toFixed(3);
      } else if (entry.heroElement && entry.page.hero !== entry.heroElement) {
        entry.clone.style.opacity = '0';
        entry.heroElement.style.removeProperty('visibility');
      }
    } else {
      element.style.transform = `translate3d(${(1 - clamp(p, -0.1, 1.2)) * width + x}px, 0, 0)`;
      element.style.setProperty('--page-bg', '1');
      element.style.setProperty('--page-content', '1');
    }
    shiftLayers(below, entry.zoomed ? 0 : underlayShift(visible, width), visible);
  }

  function showSource(entry) {
    entry.source?.style.removeProperty('opacity');
  }

  function removeClone(entry) {
    if (!entry.clone) return;
    entry.clone.remove();
    entry.clone = null;
    entry.heroElement?.style.removeProperty('visibility');
    entry.heroElement = null;
  }

  function makeClone(entry, image) {
    const hero = entry.page.hero;
    if (!entry.source || !hero || !entry.source.isConnected) return false;
    entry.from = rectIn(entry.source, host);
    entry.to = rectIn(hero, host);
    const clone = document.createElement('img');
    clone.className = 'page-clone';
    clone.src = image.currentSrc || image.src;
    clone.alt = '';
    clone.style.objectPosition = getComputedStyle(image).objectPosition;
    host.append(clone);
    entry.clone = clone;
    entry.heroElement = hero;
    hero.style.visibility = 'hidden';
    return true;
  }

  function retarget(entry) {
    const next = entry.page.returnTo?.();
    if (!next || next === entry.source || !next.isConnected) return;
    showSource(entry);
    entry.source = next;
  }

  function finishPop(entry) {
    const index = stack.indexOf(entry);
    if (index >= 0) stack.splice(index, 1);
    shiftLayers(underlay(index), 0, 0);
    showSource(entry);
    removeClone(entry);
    entry.page.element.remove();
    entry.page.destroy?.();
    onChange?.();
  }

  function animateOut(entry, velocity = 0) {
    entry.closing = true;
    if (entry.clone && entry.heroElement !== entry.page.hero) removeClone(entry);
    if (entry.mode === 'hero' && entry.motion.get('x') === 0) retarget(entry);
    if (entry.mode === 'hero' && entry.motion.get('x') === 0 && entry.source?.isConnected && (entry.clone || makeClone(entry, entry.page.hero))) {
      entry.from = rectIn(entry.source, host);
      entry.to = rectIn(entry.page.hero, host);
      entry.motion.to({ p: 0 }, { per: { p: Motion.spring('sheetClose') } }).then((done) => done && finishPop(entry));
      return;
    }
    removeClone(entry);
    entry.mode = 'slide';
    const width = host.clientWidth;
    entry.motion.to({ x: width }, { per: { x: Motion.spring('sheetClose') }, velocity: { x: velocity } }).then((done) => done && finishPop(entry));
  }

  function attachEdgeSwipe(entry) {
    createDrag(entry.page.element, {
      axis: 'x',
      accept: (event) => {
        const left = entry.page.element.getBoundingClientRect().left;
        return !entry.closing && stack[stack.length - 1] === entry && event.clientX - left < EDGE;
      },
      onStart() {
        entry.motion.stop();
        if (entry.mode === 'hero') {
          removeClone(entry);
          entry.motion.set({ p: 1 });
          entry.mode = 'slide';
          showSource(entry);
        }
      },
      onMove({ dx }) {
        entry.motion.set({ x: Math.max(0, dx) });
      },
      onEnd({ dx, velocity }) {
        const width = host.clientWidth;
        if (dx > width * BACK_SHARE || velocity.x > BACK_VELOCITY) {
          Haptics.tick();
          entry.swiped = velocity.x;
          goBack();
        } else {
          entry.motion.to({ x: 0 }, { per: { x: Motion.spring('release') }, velocity: { x: velocity.x } });
        }
      },
    });
  }

  return {
    get depth() { return stack.length; },
    get top() { return stack[stack.length - 1]?.page || null; },
    push(page, { from } = {}) {
      host.append(page.element);
      page.element.classList.add('page');
      page.onMount?.();
      const entry = { page, source: from || null, motion: createMotion({ p: 0, x: 0 }), mode: 'slide', clone: null, closing: false };
      stack.push(entry);
      entry.motion.onUpdate(() => paint(entry));
      if (from && page.hero && makeClone(entry, from)) {
        entry.mode = 'hero';
        entry.zoomed = true;
        from.style.opacity = '0';
      }
      entry.motion.set({ p: 0, x: 0 });
      entry.motion.to({ p: 1 }, { per: { p: Motion.spring(entry.mode === 'hero' ? 'sheet' : 'soft') } }).then((done) => {
        if (done && entry.mode === 'hero' && !entry.closing) {
          removeClone(entry);
          showSource(entry);
        }
      });
      attachEdgeSwipe(entry);
      page.element.querySelector('[data-page-back]')?.addEventListener('click', () => goBack());
      pushBack(() => animateOut(entry, entry.swiped || 0));
      page.onShow?.();
      onChange?.();
      return page;
    },
    pop() {
      if (stack.length) goBack();
    },
    popAll() {
      if (stack.length) goBack(stack.length);
    },
    surface(scheme) {
      const top = stack[stack.length - 1];
      return top?.page.surface ? top.page.surface(scheme) : scheme;
    },
  };
}
