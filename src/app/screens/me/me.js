import { bus } from '../../core/events.js';
import { createScroller } from '../../core/scroller.js';
import { cancelWithUndo } from '../../flows/booking/booking-detail.js';
import { Bookings } from '../../services/bookings.js';
import { Favorites } from '../../services/favorites.js';
import { Stamps } from '../../services/stamps.js';
import { miniature } from '../../ui/stamp-art/stamp-art.js';
import { ticketRow } from './me-tickets.js';

export function createMe(root, { shows, exhibitions, stamps, island, bookingDetail, routes, onScroll }) {
  const list = root.querySelector('[data-me-bookings]');
  const empty = root.querySelector('[data-me-empty]');
  const favorites = root.querySelector('[data-me-favorites]');
  const favoritesEmpty = root.querySelector('[data-me-favorites-empty]');
  const seals = root.querySelector('[data-me-stamp-seals]');
  const stampCount = root.querySelector('[data-me-stamp-count]');

  async function renderBookings() {
    const upcoming = await Bookings.upcoming();
    list.textContent = '';
    upcoming.forEach((booking) => {
      const show = shows.find((item) => item.id === booking.showId) || shows[0];
      list.append(ticketRow(booking, show, {
        onOpen: (trigger, item) => bookingDetail.open(trigger, item),
        onCancel: (item) => cancelWithUndo(item, island),
      }));
    });
    empty.hidden = upcoming.length > 0;
  }

  async function renderFavorites() {
    const ids = await Favorites.all();
    favorites.textContent = '';
    exhibitions.filter((item) => ids.includes(item.id)).forEach((item) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'me-fav';
      row.dataset.pressable = '0.98';
      row.textContent = `${item.title} · ${item.subtitle}`;
      row.addEventListener('click', () => routes.exhibition(item));
      favorites.append(row);
    });
    favoritesEmpty.hidden = favorites.childElementCount > 0;
  }

  async function renderStamps() {
    const collected = await Stamps.all();
    const count = stamps.filter((stamp) => collected[stamp.id]).length;
    seals.replaceChildren(...stamps.map((stamp) => miniature(stamp, collected[stamp.id])));
    stampCount.textContent = count >= stamps.length ? '全部集滿了' : count === 0 ? '開始集章' : `已集到 ${count} 枚`;
  }

  root.querySelector('[data-me-go]').addEventListener('click', () => bus.emit('navigate', 'shows'));
  root.querySelector('[data-me-stamps]').addEventListener('click', () => routes.stamps());
  root.querySelector('[data-me-settings]').addEventListener('click', () => routes.settings());
  bus.on('bookings:changed', renderBookings);
  bus.on('favorites:changed', renderFavorites);
  bus.on('stamps:changed', renderStamps);
  renderBookings();
  renderFavorites();
  renderStamps();

  const scrollEl = root.querySelector('[data-scroll]');
  const scroller = createScroller(scrollEl, { onScroll });

  return {
    element: root,
    scroller,
    layers: [scrollEl],
    surface(scheme) {
      return scheme;
    },
    setVisible(on) {
      if (on) renderBookings();
    },
  };
}
