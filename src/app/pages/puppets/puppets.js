import markup from './puppets.html?raw';
import { mount } from '../../core/dom.js';
import { applyImage } from '../../services/images.js';
import { hydrateIcons } from '../../ui/icons/icons.js';
import { createPager } from '../../ui/pager/pager.js';

function slide(puppet) {
  const page = document.createElement('article');
  page.className = 'puppet-slide';
  page.setAttribute('aria-label', `${puppet.role} ${puppet.name}`);
  page.innerHTML = '<img class="puppet-slide__image" alt="" decoding="async"><div class="puppet-slide__body page__fade"><p class="puppet-slide__role"></p><h2 class="puppet-slide__name"></h2><p class="puppet-slide__text puppet-slide__text--role"></p><p class="puppet-slide__text"></p></div>';
  applyImage(page.querySelector('img'), puppet.slot);
  page.querySelector('.puppet-slide__role').textContent = puppet.role;
  page.querySelector('.puppet-slide__name').textContent = puppet.name;
  const texts = page.querySelectorAll('.puppet-slide__text');
  texts[0].textContent = puppet.roleText;
  texts[1].textContent = puppet.story;
  return page;
}

export function createPuppetPage(puppets, startIndex, tiles = []) {
  const holder = document.createElement('div');
  mount(holder, markup);
  hydrateIcons(holder);
  const element = holder.firstElementChild;
  const track = element.querySelector('[data-pager-track]');
  puppets.forEach((puppet) => track.append(slide(puppet)));
  const slides = [...track.children];
  const pager = createPager(element.querySelector('[data-pager]'), track, { gap: 0, dots: element.querySelector('[data-pager-dots]') });

  return {
    element,
    get hero() {
      return slides[pager.index].querySelector('.puppet-slide__image');
    },
    returnTo() {
      return tiles[pager.index] || null;
    },
    surface() {
      return 'dark';
    },
    onMount() {
      pager.jump(startIndex);
    },
  };
}
