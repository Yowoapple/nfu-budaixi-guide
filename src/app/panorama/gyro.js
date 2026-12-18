const PROBE_MS = 900;

export function hasOrientationApi() {
  return typeof window.DeviceOrientationEvent !== 'undefined';
}

export function createGyro(camera) {
  let base = null;
  let active = false;
  let received = false;

  function onOrientation(event) {
    if (event.alpha === null || event.beta === null) return;
    received = true;
    const yaw = -event.alpha;
    const pitch = event.beta - 90;
    if (!base) base = { yaw, pitch };
    let dYaw = yaw - base.yaw;
    if (dYaw > 180) dYaw -= 360;
    if (dYaw < -180) dYaw += 360;
    camera.setGyro({ yaw: dYaw, pitch: pitch - base.pitch });
  }

  async function requestPermission() {
    const api = window.DeviceOrientationEvent;
    if (api && typeof api.requestPermission === 'function') {
      try {
        return (await api.requestPermission()) === 'granted';
      } catch {
        return false;
      }
    }
    return true;
  }

  return {
    get active() { return active; },
    async start() {
      if (active) return true;
      if (!(await requestPermission())) return false;
      base = null;
      received = false;
      active = true;
      window.addEventListener('deviceorientation', onOrientation);
      await new Promise((resolve) => window.setTimeout(resolve, PROBE_MS));
      if (!received) {
        this.stop();
        return false;
      }
      return true;
    },
    stop() {
      active = false;
      base = null;
      window.removeEventListener('deviceorientation', onOrientation);
      camera.setGyro({ yaw: 0, pitch: 0 });
    },
  };
}
