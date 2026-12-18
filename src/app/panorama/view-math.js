const DEG = Math.PI / 180;

export function horizontalFov(fov, aspect) {
  return (2 * Math.atan(Math.tan((fov * DEG) / 2) * aspect)) / DEG;
}

export function viewLimits({ span, wrap, fov, aspect, fovRange }) {
  const maxFov = wrap ? fovRange[1] : Math.min(fovRange[1], span.v);
  const minFov = Math.min(fovRange[0], maxFov);
  const hfov = horizontalFov(fov, aspect);
  const yaw = wrap ? null : Math.max(0, (span.h - hfov) / 2);
  const pitch = wrap ? 90 - fov / 2 - 2 : Math.max(0, (span.v - fov) / 2);
  return { yaw, pitch, minFov, maxFov };
}

export function project({ yaw, pitch }, view, width, height) {
  const ty = (yaw - view.yaw) * DEG;
  const p = pitch * DEG;
  let x = Math.cos(p) * Math.sin(ty);
  let y = Math.sin(p);
  let z = -Math.cos(p) * Math.cos(ty);
  const vp = -view.pitch * DEG;
  const cy = Math.cos(vp);
  const sy = Math.sin(vp);
  const y2 = y * cy - z * sy;
  const z2 = y * sy + z * cy;
  y = y2;
  z = z2;
  if (z >= -0.01) return null;
  const tanHalf = Math.tan((view.fov * DEG) / 2);
  const aspect = width / height;
  const nx = x / (-z * tanHalf * aspect);
  const ny = y / (-z * tanHalf);
  if (Math.abs(nx) > 1.3 || Math.abs(ny) > 1.3) return null;
  return { x: ((nx + 1) / 2) * width, y: ((1 - ny) / 2) * height };
}

export function wrapDegrees(value) {
  return ((((value + 180) % 360) + 360) % 360) - 180;
}
