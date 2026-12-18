import { imageFor, isDelivered } from '../services/images.js';

const FULL_SPAN = { h: 360, v: 180 };

export function availableScenes(list) {
  return list
    .map((scene) => {
      const image = imageFor(scene.slot);
      if (!image) return null;
      const delivered = isDelivered(scene.slot);
      if (!delivered && !scene.placeholderSpan) return null;
      const span = delivered ? FULL_SPAN : { h: scene.placeholderSpan[0], v: scene.placeholderSpan[1] };
      return { ...scene, src: image.src, span, wrap: delivered, fov: delivered ? 75 : span.v, range: delivered ? [35, 100] : [24, span.v] };
    })
    .filter(Boolean);
}
