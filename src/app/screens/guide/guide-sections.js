import { applyImage } from '../../services/images.js';
import { buildFloorSvg } from '../../ui/floor-plan/floor-plan.js';
import { icon } from '../../ui/icons/icons.js';

export function mapsUrl(query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function renderMapPreview(host, floors) {
  host.textContent = '';
  host.append(buildFloorSvg(floors.floors[0], floors.size, { interactive: false }));
}

export function renderPuppets(host, puppets, onOpen) {
  host.textContent = '';
  const images = [];
  puppets.forEach((puppet, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'puppet-tile';
    tile.dataset.pressable = '0.96';
    tile.setAttribute('aria-label', `${puppet.role} ${puppet.name}`);
    tile.innerHTML = '<img class="puppet-tile__image" alt="" decoding="async"><span class="puppet-tile__label glass glass--dark"><span class="puppet-tile__role"></span><span class="puppet-tile__name"></span></span>';
    const image = tile.querySelector('img');
    images.push(image);
    applyImage(image, puppet.slot);
    tile.querySelector('.puppet-tile__role').textContent = puppet.role;
    tile.querySelector('.puppet-tile__name').textContent = puppet.name;
    tile.addEventListener('click', () => onOpen(index, image, images));
    host.append(tile);
  });
}

export function renderPlaces(host, places, openExternal) {
  host.textContent = '';
  places.forEach((place) => {
    const card = document.createElement('article');
    card.className = 'place';
    card.innerHTML = `<div class="place__head"><h3 class="place__name"></h3><span class="place__walk">${icon('footprints')}<span></span></span></div><p class="body-text place__text"></p><button class="button button--quiet place__go" type="button" data-pressable>${icon('arrow-out')}<span>用地圖導航</span></button>`;
    card.querySelector('.place__name').textContent = place.name;
    card.querySelector('.place__walk span').textContent = place.walk;
    card.querySelector('.place__text').textContent = place.text;
    card.querySelector('.place__go').addEventListener('click', () => openExternal(mapsUrl(place.query)));
    host.append(card);
  });
}
