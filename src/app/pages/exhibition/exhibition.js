import markup from './exhibition.html?raw';
import { mount } from '../../core/dom.js';
import { bus } from '../../core/events.js';
import { createScroller } from '../../core/scroller.js';
import { Favorites } from '../../services/favorites.js';
import { applyImage } from '../../services/images.js';
import { hydrateIcons } from '../../ui/icons/icons.js';
import { createPager } from '../../ui/pager/pager.js';

function untilLabel(iso) {
  const date = new Date(`${iso}T00:00:00`);
  return `展到 ${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

function highlightCard(item) {
  const card = document.createElement('article');
  card.className = 'highlight';
  card.innerHTML = '<img class="highlight__image" alt="" decoding="async"><div class="highlight__body"><h3 class="highlight__title"></h3><p class="highlight__text"></p></div>';
  applyImage(card.querySelector('img'), item.image);
  card.querySelector('.highlight__title').textContent = item.title;
  card.querySelector('.highlight__text').textContent = item.text;
  return card;
}

export function createExhibitionPage(exhibition, { island, openMap }) {
  const holder = document.createElement('div');
  mount(holder, markup);
  hydrateIcons(holder);
  const element = holder.firstElementChild;
  const hero = element.querySelector('[data-page-hero]');
  const fav = element.querySelector('[data-exhibit-fav]');

  applyImage(hero, exhibition.image);
  hero.alt = `${exhibition.title} ${exhibition.subtitle}`;
  element.querySelector('[data-exhibit-title]').textContent = exhibition.title;
  element.querySelector('[data-exhibit-subtitle]').textContent = exhibition.subtitle;
  element.querySelector('[data-exhibit-place]').textContent = exhibition.place;
  element.querySelector('[data-exhibit-until]').textContent = untilLabel(exhibition.until);
  element.querySelector('[data-exhibit-text]').textContent = exhibition.description;

  const track = element.querySelector('[data-pager-track]');
  exhibition.highlights.forEach((item) => track.append(highlightCard(item)));
  createPager(element.querySelector('[data-pager]'), track, { gap: 12, dots: element.querySelector('[data-pager-dots]') });

  async function paintFavorite() {
    const on = await Favorites.has(exhibition.id);
    fav.classList.toggle('is-on', on);
    fav.setAttribute('aria-pressed', String(on));
  }

  fav.addEventListener('click', async () => {
    const added = await Favorites.toggle(exhibition.id);
    island.notice({ icon: added ? 'heart-fill' : 'heart', text: added ? '已加入收藏' : '已取消收藏' });
  });
  const off = bus.on('favorites:changed', paintFavorite);
  paintFavorite();

  element.querySelector('[data-exhibit-map]').addEventListener('click', () => openMap(exhibition.room));

  let scrollY = 0;
  createScroller(element.querySelector('[data-scroll]'), {
    onScroll(y) {
      scrollY = y;
      bus.emit('surface:refresh');
    },
  });

  return {
    element,
    hero,
    surface(scheme) {
      return scrollY > hero.offsetHeight - 60 ? scheme : 'dark';
    },
    destroy: off,
  };
}
