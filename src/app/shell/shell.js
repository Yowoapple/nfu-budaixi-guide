import { bus } from '../core/events.js';
import { createMotion } from '../motion/animator.js';
import { Motion } from '../motion/presets.js';
import { setStatusSurface } from '../system-bar.js';

const COMPACT_AFTER = 120;
const DIRECTION_SLOP = 10;

export function createShell({ screensRoot, screens, tabBar, navigators = {} }) {
  const motions = new Map();
  let current = 'home';
  let lastY = 0;
  let revealed = 0;
  let overlay = false;

  function scheme() {
    return document.documentElement.dataset.scheme === 'light' ? 'light' : 'dark';
  }

  function updateSurface() {
    if (overlay) return;
    if (revealed < 0.5) return setStatusSurface('light');
    const nav = navigators[current];
    setStatusSurface(nav && nav.depth > 0 ? nav.surface(scheme()) : screens[current].surface(scheme()));
  }

  Object.entries(screens).forEach(([name, screen]) => {
    const motion = createMotion({ o: name === current ? 1 : 0, s: 1 });
    motion.onUpdate(({ o, s }) => {
      screen.element.style.opacity = o > 0.999 ? '' : String(Math.max(0, o));
      screen.element.style.transform = Math.abs(s - 1) < 0.0005 ? '' : `scale(${s})`;
      screen.element.classList.toggle('is-visible', o > 0.001);
      screen.element.toggleAttribute('inert', name !== current);
    });
    motion.set({ o: name === current ? 1 : 0, s: 1 });
    motions.set(name, motion);
  });

  function show(name) {
    if (!screens[name] || name === current) {
      if (name === current) {
        const nav = navigators[name];
        if (nav && nav.depth > 0) nav.popAll();
        else screens[name].scroller.toTop();
      }
      return;
    }
    const previous = current;
    current = name;
    screens[previous].setVisible(false);
    screens[name].setVisible(true);
    const leaving = motions.get(previous);
    const entering = motions.get(name);
    leaving.to({ o: 0, s: 0.985 }, { per: { o: { response: 0.22, damping: 1 }, s: Motion.spring('focus') } });
    if (entering.get('o') < 0.01) entering.set({ s: 0.97 });
    entering.to({ o: 1, s: 1 }, { per: { o: { response: 0.28, damping: 1 }, s: Motion.spring('soft') } });
    screens[name].element.removeAttribute('inert');
    screens[previous].element.setAttribute('inert', '');
    lastY = screens[name].scroller.top;
    tabBar.setCompact(false);
    if (tabBar.current !== name) tabBar.select(name, { silent: true });
    updateSurface();
  }

  function handleScroll(name, y) {
    if (name !== current) return;
    if (y > lastY + DIRECTION_SLOP && y > COMPACT_AFTER) {
      tabBar.setCompact(true);
      lastY = y;
    } else if (y < lastY - DIRECTION_SLOP) {
      tabBar.setCompact(false);
      lastY = y;
    }
    updateSurface();
  }

  bus.on('navigate', show);
  bus.on('surface:refresh', () => updateSurface());
  new MutationObserver(updateSurface).observe(document.documentElement, { attributes: true, attributeFilter: ['data-scheme'] });

  return {
    show,
    handleScroll,
    get current() { return current; },
    reveal(p) {
      revealed = p;
      screensRoot.style.transform = p >= 0.999 ? '' : `translate3d(0, ${(1 - p) * 56}px, 0) scale(${0.94 + 0.06 * p})`;
      tabBar.setReveal(Math.max(0, (p - 0.35) / 0.65), true);
      screens.home.setVisible(p > 0.05 && current === 'home');
      updateSurface();
    },
    setOverlay(on) {
      overlay = on;
      if (!on) updateSurface();
    },
    refreshSurface: updateSurface,
  };
}
