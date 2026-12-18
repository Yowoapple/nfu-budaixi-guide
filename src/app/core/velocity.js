const WINDOW_MS = 90;

export function createVelocityTracker() {
  let samples = [];

  return {
    reset(x = 0, y = 0) {
      samples = [{ t: performance.now(), x, y }];
    },
    add(x, y) {
      const t = performance.now();
      samples.push({ t, x, y });
      samples = samples.filter((sample) => t - sample.t <= WINDOW_MS);
    },
    get() {
      if (samples.length < 2) return { x: 0, y: 0 };
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt <= 0) return { x: 0, y: 0 };
      return { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
    },
  };
}
