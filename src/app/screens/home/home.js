import { bus } from '../../core/events.js';
import { createScroller } from '../../core/scroller.js';
import { clamp } from '../../motion/math.js';
import { Favorites } from '../../services/favorites.js';
import { applyImage } from '../../services/images.js';
import { createHeroVideo } from './hero-video.js';
import { createHomeStatus } from './home-status.js';

export function createHome(root, { museum, show, exhibition, booking, panorama, player, island, routes, onScroll }) {
  const hero = root.querySelector('[data-home-hero]');
  const shade = root.querySelector('[data-home-shade]');
  const stage = root.querySelector('[data-home-stage]');
  const exhibitCard = root.querySelector('[data-exhibit]');
  const fav = root.querySelector('[data-fav]');
  const panoButton = root.querySelector('[data-pano-open]');
  const video = createHeroVideo(root.querySelector('[data-home-video]'));
  let scrollY = 0;
  let pullY = 0;
  let frame = 0;
  let visible = false;

  createHomeStatus(root, { museum, show });

  root.querySelector('[data-exhibit-title]').textContent = exhibition.title;
  root.querySelector('[data-exhibit-subtitle]').textContent = exhibition.subtitle;
  exhibitCard.setAttribute('aria-label', `${exhibition.title} ${exhibition.subtitle}`);
  applyImage(root.querySelector('[data-exhibit-image]'), exhibition.image);
  applyImage(root.querySelector('[data-pano-image]'), 'pano-theatre');
  root.querySelector('[data-pano-section]').hidden = !panorama.available;

  function heroHeight() {
    return hero.offsetHeight || 600;
  }

  function paint() {
    frame = 0;
    const h = heroHeight();
    const y = scrollY;
    const stretch = 1 + pullY / h;
    hero.style.transform = `translate3d(0, ${-Math.max(0, y) * 0.42}px, 0) scale(${stretch})`;
    shade.style.opacity = String(clamp(y / (h * 0.7), 0, 1));
    stage.style.opacity = String(1 - clamp((y - h * 0.15) / (h * 0.4), 0, 1));
    stage.style.transform = pullY ? `translate3d(0, ${pullY * 0.6}px, 0)` : '';
    video.setPlaying(visible && y < h);
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  const scroller = createScroller(root.querySelector('[data-scroll]'), {
    onScroll(y) {
      scrollY = y;
      request();
      onScroll?.(y);
    },
    onPull(p) {
      pullY = p;
      request();
    },
  });

  async function paintFavorite() {
    fav.classList.toggle('is-on', await Favorites.has(exhibition.id));
  }

  exhibitCard.addEventListener('longpress', async () => {
    const added = await Favorites.toggle(exhibition.id);
    island.notice({ icon: added ? 'heart-fill' : 'heart', text: added ? '已加入收藏' : '已取消收藏' });
  });
  const exhibitImage = root.querySelector('[data-exhibit-image]');
  exhibitCard.addEventListener('click', () => routes.exhibition(exhibition, exhibitImage));
  exhibitCard.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') routes.exhibition(exhibition, exhibitImage);
  });
  bus.on('favorites:changed', paintFavorite);
  paintFavorite();

  root.querySelector('[data-book]').addEventListener('click', (event) => booking.open(event.currentTarget));
  panoButton.addEventListener('click', () => panorama.open(panoButton, 'theatre'));
  root.querySelector('[data-play]').addEventListener('click', () => player.open(hero, video.element, { hold: video.hold }));

  return {
    element: root,
    scroller,
    layers: [hero, root.querySelector('[data-scroll]')],
    surface(scheme) {
      return scrollY > heroHeight() * 0.5 ? scheme : 'dark';
    },
    setVisible(on) {
      visible = on;
      request();
    },
  };
}
