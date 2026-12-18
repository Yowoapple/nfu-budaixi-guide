import { bus } from '../core/events.js';
import { Store } from './store.js';

export async function clearAllData() {
  await Store.set('bookings', []);
  await Store.set('favorites', []);
  await Store.set('stamps', {});
  bus.emit('bookings:changed', { booking: null, change: 'cleared' });
  bus.emit('favorites:changed', { id: null, added: false });
  bus.emit('stamps:changed', { id: null, entry: null });
}
