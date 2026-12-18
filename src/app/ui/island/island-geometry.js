export const ISLAND_SHAPES = {
  hidden: { w: 30, h: 30, r: 15, o: 0 },
  compact: { w: 188, h: 34, r: 17, o: 1 },
  notice: { w: 250, h: 44, r: 22, o: 1 },
  action: { w: 320, h: 48, r: 24, o: 1 },
  expanded: { w: 0, h: 84, r: 34, o: 1 },
};

export function shapeFor(state, screenWidth) {
  const base = ISLAND_SHAPES[state] || ISLAND_SHAPES.hidden;
  if (state === 'expanded') return { ...base, w: Math.min(400, screenWidth - 24) };
  if (state === 'action') return { ...base, w: Math.min(base.w, screenWidth - 24) };
  return base;
}

export function layerOpacity(state) {
  return {
    compact: state === 'compact' ? 1 : 0,
    notice: state === 'notice' || state === 'action' ? 1 : 0,
    expanded: state === 'expanded' ? 1 : 0,
  };
}
