import { bus } from '../core/events.js';
import { bookingCode, request } from './api.js';
import { Store } from './store.js';

const KEY = 'bookings';

async function all() {
  return Store.get(KEY, []);
}

const handlers = {
  async 'booking.create'({ showId, start, party, name }) {
    const list = await all();
    const booking = {
      id: bookingCode(new Date(start)),
      showId,
      start,
      party,
      name: name || '訪客',
      createdAt: new Date().toISOString(),
    };
    await Store.set(KEY, [...list, booking]);
    return booking;
  },
  async 'booking.cancel'({ id }) {
    const list = await all();
    const removed = list.find((item) => item.id === id) || null;
    await Store.set(KEY, list.filter((item) => item.id !== id));
    return removed;
  },
};

export const Bookings = {
  all,
  async upcoming(now = new Date()) {
    const list = await all();
    return list.filter((item) => new Date(item.start).getTime() > now.getTime() - 30 * 60000).sort((a, b) => a.start.localeCompare(b.start));
  },
  async create(payload) {
    const booking = await request('booking.create', payload, handlers);
    bus.emit('bookings:changed', { booking, change: 'created' });
    return booking;
  },
  async cancel(id) {
    const removed = await handlers['booking.cancel']({ id });
    bus.emit('bookings:changed', { booking: removed, change: 'cancelled' });
    return removed;
  },
  async restore(booking) {
    const list = await all();
    if (!list.some((item) => item.id === booking.id)) await Store.set(KEY, [...list, booking]);
    bus.emit('bookings:changed', { booking, change: 'restored' });
    return booking;
  },
};
