export function createEmitter() {
  const map = new Map();
  return {
    on(type, listener) {
      if (!map.has(type)) map.set(type, new Set());
      map.get(type).add(listener);
      return () => map.get(type).delete(listener);
    },
    emit(type, detail) {
      map.get(type)?.forEach((listener) => listener(detail));
    },
  };
}

export const bus = createEmitter();
