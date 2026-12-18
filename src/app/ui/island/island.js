import { createDrag } from '../../core/drag.js';
import { Haptics } from '../../core/haptics.js';
import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';
import { setIslandOpen } from '../../system-bar.js';
import { icon } from '../icons/icons.js';
import { layerOpacity, shapeFor } from './island-geometry.js';

const SUCCESS_HOLD = 2800;
const NOTICE_HOLD = 1700;
const ACTION_HOLD = 4200;
const HEIGHT_DELAY = 40;

export function createIsland(root) {
  const shape = root.querySelector('[data-island-shape]');
  const layers = {
    compact: root.querySelector('[data-island-compact]'),
    notice: root.querySelector('[data-island-notice]'),
    expanded: root.querySelector('[data-island-expanded]'),
  };
  const compactIcon = root.querySelector('[data-island-compact-icon]');
  const compactText = root.querySelector('[data-island-compact-text]');
  const noticeIcon = root.querySelector('[data-island-notice-icon]');
  const noticeText = root.querySelector('[data-island-notice-text]');
  const title = root.querySelector('[data-island-title]');
  const detail = root.querySelector('[data-island-detail]');
  const actionButton = root.querySelector('[data-island-action]');
  let actionHandler = null;
  const ring = root.querySelector('.island__check-ring');
  const mark = root.querySelector('.island__check-mark');

  const geometry = createMotion({ w: 30, h: 30, r: 15, o: 0 });
  const content = createMotion({ compact: 0, notice: 0, expanded: 0 });
  const check = createMotion({ ring: 0, mark: 0 });

  let state = 'hidden';
  let activity = null;
  let holdTimer = 0;
  let heightTimer = 0;
  let activityTimer = 0;

  geometry.onUpdate(({ w, h, r, o }) => {
    shape.style.width = `${w}px`;
    shape.style.height = `${h}px`;
    shape.style.borderRadius = `${r}px`;
    shape.style.opacity = String(Math.min(1, Math.max(0, o)));
    root.classList.toggle('is-visible', o > 0.01);
    setIslandOpen(w > 220 || h > 50);
  });

  content.onUpdate((values) => {
    Object.entries(layers).forEach(([key, layer]) => {
      const v = Math.min(1, Math.max(0, values[key]));
      layer.style.opacity = String(v);
      layer.style.filter = v > 0.98 || v < 0.02 ? '' : `blur(${(1 - v) * 6}px)`;
      layer.style.visibility = v < 0.01 ? 'hidden' : 'visible';
    });
  });

  check.onUpdate(({ ring: r, mark: m }) => {
    ring.style.strokeDashoffset = String(1 - r);
    mark.style.strokeDashoffset = String(1 - m);
  });

  function restingState() {
    return activity ? 'compact' : 'hidden';
  }

  function go(next) {
    state = next;
    root.dataset.state = next;
    const screenWidth = root.parentElement?.clientWidth || window.innerWidth;
    const target = shapeFor(next, screenWidth);
    root.style.setProperty('--island-expanded-width', `${shapeFor('expanded', screenWidth).w}px`);
    const closing = next === 'hidden' || next === 'compact';
    const widthSpring = Motion.spring(closing ? 'islandClose' : 'islandWidth');
    const heightSpring = Motion.spring(closing ? 'islandClose' : 'islandHeight');
    window.clearTimeout(heightTimer);
    geometry.to({ w: target.w, r: target.r, o: target.o }, { per: { w: widthSpring, r: widthSpring, o: Motion.spring('focus') } });
    const delay = closing || Motion.reduced ? 0 : HEIGHT_DELAY;
    heightTimer = window.setTimeout(() => geometry.to({ h: target.h }, { per: { h: heightSpring } }), delay);
    content.to(layerOpacity(next), { response: 0.3, damping: 0.78 });
  }

  function hold(ms) {
    window.clearTimeout(holdTimer);
    holdTimer = window.setTimeout(() => go(restingState()), ms);
  }

  function renderActivity() {
    if (!activity) return;
    compactText.textContent = activity.text();
  }

  function fillExpanded(t, d) {
    title.textContent = t;
    detail.textContent = d;
  }

  actionButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const run = actionHandler;
    actionHandler = null;
    window.clearTimeout(holdTimer);
    go(restingState());
    Haptics.select();
    run?.();
  });

  root.addEventListener('click', () => {
    window.clearTimeout(holdTimer);
    if (state === 'compact' && activity) {
      fillExpanded(activity.title, activity.detail());
      check.set({ ring: 1, mark: 1 });
      Haptics.tick();
      go('expanded');
    } else if (state === 'expanded' || state === 'notice' || state === 'action') {
      go(restingState());
    }
  });

  createDrag(root, {
    axis: 'y',
    onMove({ dy }) {
      if (dy < 0) shape.style.translate = `0 ${dy * 0.35}px`;
    },
    onEnd({ dy, velocity }) {
      shape.style.translate = '';
      if (dy < -24 || velocity.y < -500) {
        window.clearTimeout(holdTimer);
        if (state === 'compact') {
          activity = null;
          window.clearInterval(activityTimer);
          go('hidden');
        } else {
          go(restingState());
        }
      }
    },
  });

  return {
    get state() { return state; },
    success({ title: t, detail: d }) {
      fillExpanded(t, d);
      check.set({ ring: 0, mark: 0 });
      go('expanded');
      Haptics.success();
      check.to({ ring: 1 }, { response: 0.5, damping: 1 }).then((done) => {
        if (done) check.to({ mark: 1 }, { response: 0.26, damping: 1 });
      });
      hold(SUCCESS_HOLD);
    },
    notice({ icon: name, text, action }) {
      noticeIcon.innerHTML = icon(name, 'icon island__icon');
      noticeText.textContent = text;
      actionButton.hidden = !action;
      actionHandler = action ? action.run : null;
      if (action) actionButton.textContent = action.label;
      root.style.setProperty('--island-notice-width', `${shapeFor(action ? 'action' : 'notice', root.parentElement?.clientWidth || window.innerWidth).w}px`);
      go(action ? 'action' : 'notice');
      Haptics.select();
      hold(action ? ACTION_HOLD : NOTICE_HOLD);
    },
    setActivity(next) {
      activity = next;
      window.clearInterval(activityTimer);
      if (!activity) {
        if (state === 'compact') go('hidden');
        return;
      }
      compactIcon.innerHTML = icon(activity.icon || 'ticket-fill', 'icon island__icon');
      renderActivity();
      activityTimer = window.setInterval(renderActivity, 15000);
      if (state === 'hidden') go('compact');
    },
  };
}
