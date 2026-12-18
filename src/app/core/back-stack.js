const stack = [];

window.addEventListener('popstate', (event) => {
  const depth = event.state && typeof event.state.yph === 'number' ? event.state.yph : 0;
  while (stack.length > depth) {
    const entry = stack.pop();
    entry();
  }
});

export function pushBack(handler) {
  stack.push(handler);
  window.history.pushState({ yph: stack.length }, '');
}

export function goBack(levels = 1) {
  const count = Math.min(levels, stack.length);
  if (count > 0) window.history.go(-count);
}

export function hasBack() {
  return stack.length > 0;
}
