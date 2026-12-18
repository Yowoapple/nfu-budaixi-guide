const formatter = new Intl.DateTimeFormat('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });

export function startClock(node) {
  let timer = 0;

  function tick() {
    node.textContent = formatter.format(new Date());
    const now = Date.now();
    timer = window.setTimeout(tick, 60000 - (now % 60000) + 20);
  }

  tick();
  return () => window.clearTimeout(timer);
}

export function setSurface(nodes, surface) {
  nodes.forEach((node) => {
    node.dataset.surface = surface === 'dark' ? 'dark' : 'light';
  });
}
