import { bus } from '../core/events.js';
import { Store } from './store.js';

const KEY = 'favorites';

export const Favorites = {
  async all() {
    return Store.get(KEY, []);
  },
  async has(id) {
    return (await this.all()).includes(id);
  },
  async toggle(id) {
    const list = await this.all();
    const next = list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
    await Store.set(KEY, next);
    const added = next.includes(id);
    bus.emit('favorites:changed', { id, added });
    return added;
  },
};
