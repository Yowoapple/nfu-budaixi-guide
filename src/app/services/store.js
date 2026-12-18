const DB_NAME = 'yph-data';
const STORE = 'kv';
let opening = null;
const memory = new Map();

function open() {
  if (opening) return opening;
  opening = new Promise((resolve) => {
    if (!('indexedDB' in window)) return resolve(null);
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
  return opening;
}

function run(mode, action) {
  return open().then((db) => new Promise((resolve, reject) => {
    if (!db) return resolve(undefined);
    const tx = db.transaction(STORE, mode);
    const request = action(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
  }));
}

export const Store = {
  async get(key, fallback) {
    const value = await run('readonly', (store) => store.get(key)).catch(() => undefined);
    if (value === undefined) return memory.has(key) ? memory.get(key) : fallback;
    return value;
  },
  async set(key, value) {
    memory.set(key, value);
    await run('readwrite', (store) => store.put(value, key)).catch(() => {});
    return value;
  },
};
