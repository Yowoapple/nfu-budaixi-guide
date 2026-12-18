import { icon } from '../icons/icons.js';
import { imagesFor } from '../../services/images.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function node(name, attrs = {}) {
  const element = document.createElementNS(SVG_NS, name);
  Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, String(value)));
  return element;
}

function roomTag(room, collected) {
  const [x, y] = room.anchor;
  const tag = node('g', { class: 'floor__tag', transform: `translate(${x} ${y})` });
  const width = room.name.length * 14 + 22 + (room.stamp ? 17 : 0);
  tag.append(node('rect', { class: 'floor__paper', x: -width / 2, y: -15, width, height: 30, rx: 15 }));
  const label = node('text', { class: 'floor__label', x: room.stamp ? 8.5 : 0, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
  label.textContent = room.name;
  tag.append(label);
  if (room.stamp) {
    const stamp = node('g', { transform: `translate(${8 - width / 2} -8)` });
    stamp.innerHTML = icon(collected ? 'seal-check' : 'seal', 'floor__stamp');
    stamp.firstElementChild.setAttribute('width', '16');
    stamp.firstElementChild.setAttribute('height', '16');
    tag.append(stamp);
  }
  return tag;
}

export function buildFloorSvg(floor, [width, height], { interactive = true, stamps = {} } = {}) {
  const svg = node('svg', { viewBox: `0 0 ${width} ${height}`, class: 'floor', role: interactive ? 'group' : 'img', 'aria-label': floor.label });
  const art = imagesFor('floor-plan').find(({ src }) => src.endsWith('/' + floor.art));
  if (art) svg.append(node('image', { href: art.src, width, height }));
  if (!interactive && art) return svg;
  floor.rooms.forEach((room) => {
    const collected = Boolean(stamps[room.stamp]);
    const group = node('g', { class: 'floor__room', 'aria-label': room.name });
    if (interactive) {
      group.dataset.room = room.id;
      group.setAttribute('tabindex', '0');
      group.setAttribute('role', 'button');
    }
    group.append(node('polygon', { points: room.points, class: 'floor__shape' }), roomTag(room, collected));
    svg.append(group);
  });
  return svg;
}

export function roomOf(svg, id) {
  return svg.querySelector(`[data-room="${id}"]`);
}
