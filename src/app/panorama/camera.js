import { rubberClamp } from '../motion/math.js';
import { springCoefficients } from '../motion/spring.js';
import { viewLimits, wrapDegrees } from './view-math.js';

const FRICTION = 0.92;
const STOP_SPEED = 0.4;
const RUBBER_DEG = 18;
const BACK = springCoefficients(0.42, 0.9);
const ZOOM = springCoefficients(0.34, 0.86);

export function createCamera({ onChange }) {
  const state = { yaw: 0, pitch: 0, fov: 75, vYaw: 0, vPitch: 0, vFov: 0, fovTarget: 75 };
  let scene = { span: { h: 360, v: 180 }, wrap: true };
  let aspect = 1;
  let fovRange = [35, 100];
  let dragging = false;
  let frame = 0;
  let last = 0;
  let gyro = { yaw: 0, pitch: 0 };

  function limits() {
    return viewLimits({ span: scene.span, wrap: scene.wrap, fov: state.fov, aspect, fovRange });
  }

  function view() {
    const lim = limits();
    const pitch = Math.max(-89, Math.min(89, state.pitch + gyro.pitch));
    const yawRaw = state.yaw + gyro.yaw;
    const yaw = lim.yaw === null ? wrapDegrees(yawRaw) : yawRaw;
    return { yaw, pitch, fov: state.fov };
  }

  function axisStep(key, velocityKey, bound, dt) {
    if (bound === null) {
      state[key] += state[velocityKey] * dt;
      state[velocityKey] *= FRICTION ** (dt * 60);
      return Math.abs(state[velocityKey]) > STOP_SPEED;
    }
    const value = state[key];
    const outside = value > bound ? value - bound : value < -bound ? value + bound : 0;
    if (outside !== 0) {
      const force = -BACK.stiffness * outside - BACK.friction * state[velocityKey];
      state[velocityKey] += force * dt;
      state[key] += state[velocityKey] * dt;
      return Math.abs(outside) > 0.02 || Math.abs(state[velocityKey]) > STOP_SPEED;
    }
    state[key] += state[velocityKey] * dt;
    state[velocityKey] *= FRICTION ** (dt * 60);
    return Math.abs(state[velocityKey]) > STOP_SPEED;
  }

  function step(now) {
    frame = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    let moving = false;
    const fovForce = -ZOOM.stiffness * (state.fov - state.fovTarget) - ZOOM.friction * state.vFov;
    state.vFov += fovForce * dt;
    state.fov += state.vFov * dt;
    if (Math.abs(state.fov - state.fovTarget) > 0.01 || Math.abs(state.vFov) > 0.05) moving = true;
    else {
      state.fov = state.fovTarget;
      state.vFov = 0;
    }
    if (!dragging) {
      const lim = limits();
      if (axisStep('yaw', 'vYaw', lim.yaw, dt)) moving = true;
      if (axisStep('pitch', 'vPitch', lim.pitch, dt)) moving = true;
    }
    onChange(view());
    if (moving) schedule();
    else last = 0;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  return {
    view,
    configure({ span, wrap, fov, range }) {
      scene = { span, wrap };
      fovRange = range;
      state.yaw = 0;
      state.pitch = 0;
      state.vYaw = 0;
      state.vPitch = 0;
      state.vFov = 0;
      state.fov = fov;
      state.fovTarget = fov;
      gyro = { yaw: 0, pitch: 0 };
      onChange(view());
    },
    setAspect(value) {
      aspect = value;
      onChange(view());
    },
    get degreesPerPixel() {
      return state.fov;
    },
    beginDrag() {
      dragging = true;
      state.vYaw = 0;
      state.vPitch = 0;
    },
    dragBy(dYaw, dPitch) {
      const lim = limits();
      state.yaw += dYaw;
      state.pitch += dPitch;
      const yaw = lim.yaw === null ? state.yaw : rubberClamp(state.yaw, -lim.yaw, lim.yaw, RUBBER_DEG);
      const pitch = rubberClamp(state.pitch, -lim.pitch, lim.pitch, RUBBER_DEG);
      onChange({ ...view(), yaw: lim.yaw === null ? wrapDegrees(yaw + gyro.yaw) : yaw + gyro.yaw, pitch: Math.max(-89, Math.min(89, pitch + gyro.pitch)) });
      return { yaw, pitch };
    },
    endDrag(vYaw, vPitch, shown) {
      dragging = false;
      if (shown) {
        state.yaw = shown.yaw;
        state.pitch = shown.pitch;
      }
      state.vYaw = vYaw;
      state.vPitch = vPitch;
      schedule();
    },
    zoomTo(fov) {
      const lim = limits();
      state.fovTarget = Math.max(lim.minFov, Math.min(lim.maxFov, fov));
      schedule();
    },
    setFov(fov) {
      const lim = limits();
      const next = Math.max(lim.minFov * 0.85, Math.min(lim.maxFov * 1.1, fov));
      state.fov = next;
      state.fovTarget = Math.max(lim.minFov, Math.min(lim.maxFov, fov));
      state.vFov = 0;
      onChange(view());
    },
    settleZoom() {
      schedule();
    },
    get fov() {
      return state.fov;
    },
    zoomBy(factor) {
      this.zoomTo(state.fovTarget * factor);
    },
    get fovTarget() {
      return state.fovTarget;
    },
    setGyro(next) {
      gyro = next;
      onChange(view());
    },
    stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      state.vYaw = 0;
      state.vPitch = 0;
    },
  };
}
