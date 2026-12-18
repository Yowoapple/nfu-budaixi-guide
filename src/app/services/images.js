const BASE = import.meta.env.BASE_URL;
let index = null;
let loading = null;

function withBase(data) {
  Object.values(data).forEach((slot) => {
    (slot.images || []).forEach((image) => {
      if (image.src && image.src.startsWith('/')) image.src = `${BASE}${image.src.slice(1)}`;
    });
  });
  return data;
}

export function loadImages() {
  if (index) return Promise.resolve(index);
  if (!loading) {
    loading = fetch(`${BASE}images/images.json`)
      .then((response) => (response.ok ? response.json() : {}))
      .catch(() => ({}))
      .then((data) => {
        index = withBase(data);
        return index;
      });
  }
  return loading;
}

export function imagesFor(slot) {
  return (index && index[slot] && index[slot].images) || [];
}

export function imageFor(slot, position = 0) {
  return imagesFor(slot)[position] || null;
}

export function isDelivered(slot) {
  return Boolean(index && index[slot] && index[slot].delivered);
}

export function sourceFor(slot, position = 0) {
  const entry = imageFor(slot, position);
  return entry ? entry.src : '';
}

export function applySource(img, slot, position = 0) {
  const src = sourceFor(slot, position);
  if (src) img.src = src;
  return Boolean(src);
}

export function applyImage(img, slot, position = 0) {
  const entry = imageFor(slot, position);
  if (!entry) return false;
  img.src = entry.src;
  if (entry.color) img.style.backgroundColor = entry.color;
  return true;
}
