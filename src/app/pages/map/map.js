import markup from './map.html?raw';
import { mount } from '../../core/dom.js';
import { bus } from '../../core/events.js';
import { Haptics } from '../../core/haptics.js';
import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';
import { Stamps } from '../../services/stamps.js';
import { createChoice } from '../../ui/choice/choice.js';
import { buildFloorSvg, roomOf } from '../../ui/floor-plan/floor-plan.js';
import { hydrateIcons, icon } from '../../ui/icons/icons.js';
import { createZoomPan } from '../../ui/zoom-pan/zoom-pan.js';

function floorOfRoom(floors, roomId) {
  return floors.floors.find((floor) => floor.rooms.some((room) => room.id === roomId)) || floors.floors[0];
}

export function createMapPage(floors, { stamps, startRoom, openStamp, openPanorama }) {
  const holder = document.createElement('div');
  mount(holder, markup);
  hydrateIcons(holder);
  const element = holder.firstElementChild;
  const viewport = element.querySelector('[data-map-viewport]');
  const canvas = element.querySelector('[data-map-canvas]');
  const card = element.querySelector('[data-map-card]');
  const title = element.querySelector('[data-map-title]');
  const text = element.querySelector('[data-map-text]');
  const actions = element.querySelector('[data-map-actions]');
  const reveal = createMotion({ p: 0 });
  let floor = floorOfRoom(floors, startRoom);
  let svg = null;
  let selected = null;
  let collected = {};

  reveal.onUpdate(({ p }) => {
    card.style.transform = `translate3d(0, ${(1 - p) * 120}%, 0)`;
    card.style.opacity = String(Math.min(1, Math.max(0, p * 1.5)));
    card.style.visibility = p < 0.01 ? 'hidden' : 'visible';
  });
  reveal.set({ p: 0 });

  const zoom = createZoomPan(viewport, canvas, {
    minScale: 1,
    maxScale: 2.6,
    onTap(event) {
      const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-room]');
      if (hit && hit.dataset.room !== selected) select(hit.dataset.room);
      else deselect();
    },
  });

  function actionButton(label, iconName, handler, quiet = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `button ${quiet ? 'button--quiet' : 'button--accent'}`;
    button.dataset.pressable = '';
    button.innerHTML = `${icon(iconName)}<span></span>`;
    button.querySelector('span').textContent = label;
    button.addEventListener('click', () => handler(button));
    return button;
  }

  function fillCard(room) {
    title.textContent = room.name;
    text.textContent = room.text;
    actions.textContent = '';
    if (room.stamp) {
      const stamp = stamps.find((item) => item.id === room.stamp);
      if (collected[room.stamp]) actions.append(actionButton('已蓋章', 'check', (button) => openStamp(button, stamp), true));
      else actions.append(actionButton('蓋章', 'seal', (button) => openStamp(button, stamp)));
    }
    if (room.pano) actions.append(actionButton('看環景', 'globe', (button) => openPanorama(button, room.pano), true));
  }

  function select(id) {
    const room = floor.rooms.find((item) => item.id === id);
    if (!room) return;
    selected = id;
    svg.querySelectorAll('[data-room]').forEach((group) => group.classList.toggle('is-selected', group.dataset.room === id));
    fillCard(room);
    Haptics.select();
    reveal.to({ p: 1 }, Motion.spring('soft'));
    zoom.setInset(viewport.clientHeight - card.offsetTop + 12);
    const scale = svg.clientWidth / floors.size[0];
    const ox = svg.getBoundingClientRect().left - canvas.getBoundingClientRect().left;
    const oy = svg.getBoundingClientRect().top - canvas.getBoundingClientRect().top;
    const s = canvas.getBoundingClientRect().width / canvas.offsetWidth || 1;
    const [x, y] = room.anchor;
    zoom.focus({ x: ox / s + x * scale, y: oy / s + y * scale });
  }

  function deselect() {
    selected = null;
    svg?.querySelectorAll('[data-room]').forEach((group) => group.classList.remove('is-selected'));
    reveal.to({ p: 0 }, Motion.spring('sheetClose'));
    zoom.setInset(0);
    zoom.settle();
  }

  function render() {
    canvas.textContent = '';
    svg = buildFloorSvg(floor, floors.size, { stamps: collected });
    canvas.append(svg);
    svg.querySelectorAll('[data-room]').forEach((group) => {
      group.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          select(group.dataset.room);
        }
      });
    });
    if (selected && roomOf(svg, selected)) roomOf(svg, selected).classList.add('is-selected');
  }

  const choice = createChoice(element.querySelector('[data-map-floors]'), {
    options: floors.floors.map((item) => ({ value: item.id, lines: [item.label] })),
    value: floor.id,
    onChange(id) {
      floor = floors.floors.find((item) => item.id === id);
      deselect();
      render();
      zoom.reset();
    },
  });

  async function refreshStamps() {
    collected = await Stamps.all();
    render();
    if (selected) {
      const room = floor.rooms.find((item) => item.id === selected);
      if (room) fillCard(room);
    }
  }

  const off = bus.on('stamps:changed', refreshStamps);

  return {
    element,
    surface(scheme) {
      return scheme;
    },
    async onMount() {
      collected = await Stamps.all();
      render();
      choice.layout();
      zoom.reset();
      if (startRoom) window.setTimeout(() => select(startRoom), 420);
    },
    destroy: off,
  };
}
