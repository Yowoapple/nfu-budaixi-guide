let textures = null;

function grain(size, alpha) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const texture = context.createImageData(size, size);
  let seed = 8851;
  for (let i = 3; i < texture.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    texture.data[i] = alpha(seed / 4294967296);
  }
  context.putImageData(texture, 0, 0);
  return `url(${canvas.toDataURL()})`;
}

export function applyGrain(element) {
  if (!textures) {
    textures = {
      paper: grain(192, (value) => value ** 3 * 13),
      ink: grain(256, (value) => 255 * (1 - value ** 10)),
    };
  }
  element.style.setProperty('--grain', textures.paper);
  element.style.setProperty('--ink-grain', textures.ink);
}
