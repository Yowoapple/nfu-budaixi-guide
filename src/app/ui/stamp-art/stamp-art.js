import shapes from '../../data/stamp-shapes.json';
import { sourceFor } from '../../services/images.js';

const SVG = 'http://www.w3.org/2000/svg';

export function printSource(id) {
  return sourceFor(`stamp-${id}`);
}

function outline(id) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('stamp-mini__outline');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', shapes[id] || shapes.wall);
  svg.append(path);
  return svg;
}

export function miniature(stamp, entry) {
  const holder = document.createElement('span');
  holder.className = `stamp-mini${entry ? ' is-done' : ''}`;
  if (entry) {
    const img = document.createElement('img');
    img.className = 'stamp-mini__print';
    img.src = printSource(stamp.id);
    img.alt = '';
    img.draggable = false;
    img.decoding = 'async';
    img.style.rotate = `${entry.tilt || 0}deg`;
    holder.append(img);
  } else {
    holder.append(outline(stamp.id));
  }
  return holder;
}
