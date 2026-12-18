import stamps from '../data/stamps.json';
import { bus } from '../core/events.js';
import { Store } from './store.js';

const KEY = 'stamps';
const KNOWN = new Set(stamps.map((stamp) => stamp.id));

function inkLook({ tilt, offset } = {}) {
  return {
    tilt: Number.isFinite(tilt) ? tilt : Math.round((Math.random() * 10 - 5) * 10) / 10,
    offset: Number.isFinite(offset) ? offset : Math.floor(Math.random() * 180),
  };
}

export const Stamps = {
  async all() {
    return Store.get(KEY, {});
  },
  async has(id) {
    return Boolean((await this.all())[id]);
  },
  async collect(id, look) {
    if (!KNOWN.has(id)) return null;
    const map = await this.all();
    if (map[id]) return map[id];
    const entry = { at: new Date().toISOString(), ...inkLook(look) };
    await Store.set(KEY, { ...map, [id]: entry });
    bus.emit('stamps:changed', { id, entry });
    return entry;
  },
  async restamp(id, look) {
    const map = await this.all();
    if (!map[id]) return null;
    const entry = { ...map[id], ...inkLook(look) };
    await Store.set(KEY, { ...map, [id]: entry });
    bus.emit('stamps:changed', { id, entry });
    return entry;
  },
};
