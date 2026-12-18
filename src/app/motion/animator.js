import { createSpring } from './spring.js';

const active = new Set();
let rafId = null;
let lastTime = null;
let ticking = false;

function tickAll(dt) {
  ticking = true;
  try {
    Array.from(active).forEach((motion) => {
      try {
        motion.tick(dt);
      } catch (err) {
        active.delete(motion);
        console.error('animation stopped', err);
      }
    });
  } finally {
    ticking = false;
  }
}

function frame(now) {
  rafId = null;
  const dt = lastTime === null ? 1 / 60 : (now - lastTime) / 1000;
  lastTime = now;
  tickAll(dt);
  if (active.size > 0) {
    if (rafId === null) rafId = requestAnimationFrame(frame);
  } else {
    lastTime = null;
  }
}

function ensureRunning() {
  if (ticking || rafId !== null || active.size === 0) return;
  lastTime = null;
  rafId = requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') Array.from(active).forEach((motion) => motion.finish());
  });
}

export function createMotion(initial, defaults = {}) {
  const springs = new Map();
  const listeners = new Set();
  let pending = [];

  function makeSpring(value) {
    return createSpring({ value, response: defaults.response, damping: defaults.damping, restDelta: defaults.restDelta });
  }

  Object.entries(initial).forEach(([key, value]) => springs.set(key, makeSpring(value)));

  function snapshot() {
    const out = {};
    springs.forEach((spring, key) => { out[key] = spring.value; });
    return out;
  }

  function emit() {
    const values = snapshot();
    listeners.forEach((listener) => listener(values));
  }

  function resolvePending(finished) {
    const list = pending;
    pending = [];
    list.forEach((resolve) => resolve(finished));
  }

  function allSettled() {
    for (const spring of springs.values()) if (!spring.settled) return false;
    return true;
  }

  const motion = {
    get values() { return snapshot(); },
    get isAnimating() { return active.has(motion); },
    get(key) { return springs.get(key).value; },
    target(key) { return springs.get(key).target; },
    velocity(key) { return springs.get(key).velocity; },
    onUpdate(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    to(targets, config = {}) {
      resolvePending(false);
      Object.entries(targets).forEach(([key, target]) => {
        let spring = springs.get(key);
        if (!spring) {
          spring = makeSpring(target);
          springs.set(key, spring);
        }
        const params = (config.per && config.per[key]) || config;
        spring.setParams({ response: params.response ?? spring.response, damping: params.damping ?? spring.damping });
        const velocity = config.velocity && config.velocity[key];
        spring.setTarget(target, velocity);
      });
      const promise = new Promise((resolve) => pending.push(resolve));
      if (allSettled()) {
        emit();
        resolvePending(true);
      } else {
        active.add(motion);
        ensureRunning();
      }
      return promise;
    },
    set(values) {
      resolvePending(false);
      Object.entries(values).forEach(([key, value]) => {
        const spring = springs.get(key);
        if (spring) spring.snap(value);
        else springs.set(key, makeSpring(value));
      });
      if (allSettled()) active.delete(motion);
      emit();
    },
    tick(dt) {
      let done = true;
      springs.forEach((spring) => { if (!spring.step(dt)) done = false; });
      emit();
      if (done) {
        active.delete(motion);
        resolvePending(true);
      }
    },
    finish() {
      springs.forEach((spring) => spring.finish());
      active.delete(motion);
      emit();
      resolvePending(true);
    },
    stop() {
      springs.forEach((spring) => spring.snap(spring.value));
      active.delete(motion);
      resolvePending(false);
    },
  };

  return motion;
}

export const Animator = {
  get activeCount() { return active.size; },
};
