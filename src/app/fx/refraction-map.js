function cornerFor(x, y, radii) {
  if (x < 0) return y < 0 ? radii[0] : radii[3];
  return y < 0 ? radii[1] : radii[2];
}

function roundedDistance(x, y, halfW, halfH, radii) {
  const radius = cornerFor(x, y, radii);
  const qx = Math.abs(x) - (halfW - radius);
  const qy = Math.abs(y) - (halfH - radius);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - radius;
}

export function buildRefractionMap(width, height, radii, bandCss, ratio) {
  const w = Math.max(2, Math.round(width * ratio));
  const h = Math.max(2, Math.round(height * ratio));
  const scaled = radii.map((r) => Math.min(r * ratio, w / 2, h / 2));
  const band = Math.max(1, Math.min(bandCss * ratio, Math.min(w, h) * 0.4));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  const halfW = w / 2;
  const halfH = h / 2;
  const sdf = (px, py) => roundedDistance(px - halfW, py - halfH, halfW, halfH, scaled);
  for (let y = 0; y < h; y += 1) {
    const cy = y + 0.5;
    for (let x = 0; x < w; x += 1) {
      const cx = x + 0.5;
      const i = (y * w + x) * 4;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
      const depth = -sdf(cx, cy);
      let dx = 0;
      let dy = 0;
      if (depth >= 0 && depth < band) {
        const nx = sdf(cx + 1, cy) - sdf(cx - 1, cy);
        const ny = sdf(cx, cy + 1) - sdf(cx, cy - 1);
        const length = Math.hypot(nx, ny) || 1;
        const t = 1 - depth / band;
        const strength = t * t;
        dx = (-nx / length) * strength;
        dy = (-ny / length) * strength;
      }
      image.data[i] = Math.round(128 + dx * 127);
      image.data[i + 1] = Math.round(128 + dy * 127);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}
