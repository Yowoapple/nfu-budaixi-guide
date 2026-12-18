import { Animator } from '../motion/animator.js';

const KEY = 'yph.fx';
const ORDER = ['full', 'lite', 'solid'];
const SLOW_FRAME = 25;
const SLOW_SHARE = 0.25;
const WINDOW_MS = 2000;
const MIN_FRAMES = 40;
const CHECK_EVERY = 400;

const listeners = new Set();
let learned = null;
let detected = 'full';

function query(text) {
  return window.matchMedia(text).matches;
}

function read() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || '{}');
    if (ORDER.includes(saved.learned)) learned = saved.learned;
  } catch {}
}

function write() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ learned }));
  } catch {}
}

function detect() {
  if (query('(prefers-reduced-transparency: reduce)')) return 'solid';
  const memory = navigator.deviceMemory;
  const cores = navigator.hardwareConcurrency;
  if ((memory && memory <= 4) || (cores && cores <= 4)) return 'lite';
  return 'full';
}

function lower(a, b) {
  return ORDER[Math.max(ORDER.indexOf(a), ORDER.indexOf(b))];
}

function emit() {
  document.documentElement.dataset.fx = Fx.tier;
  listeners.forEach((listener) => listener(Fx.tier));
}

function monitor() {
  let frames = [];
  let last = 0;
  let running = false;

  function downgrade() {
    frames = [];
    const next = ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(Fx.tier) + 1)];
    if (next === Fx.tier) return;
    learned = next;
    write();
    emit();
  }

  function frame(now) {
    if (!running) return;
    if (last) frames.push({ t: now, d: now - last });
    last = now;
    frames = frames.filter((entry) => now - entry.t <= WINDOW_MS);
    if (frames.length >= MIN_FRAMES && frames.filter((entry) => entry.d > SLOW_FRAME).length / frames.length > SLOW_SHARE) downgrade();
    if (Animator.activeCount > 0 && document.visibilityState === 'visible') {
      window.requestAnimationFrame(frame);
    } else {
      running = false;
      last = 0;
    }
  }

  window.setInterval(() => {
    if (running || document.visibilityState !== 'visible' || Animator.activeCount === 0) return;
    running = true;
    last = 0;
    window.requestAnimationFrame(frame);
  }, CHECK_EVERY);
}

export const Fx = {
  get tier() { return learned ? lower(detected, learned) : detected; },
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  boot() {
    read();
    detected = detect();
    emit();
    monitor();
  },
};
