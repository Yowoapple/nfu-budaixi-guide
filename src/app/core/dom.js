export function mount(container, markup) {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  const fragment = template.content;
  container.append(fragment);
  return container;
}

export function $(root, selector) {
  return root.querySelector(selector);
}

export function $$(root, selector) {
  return [...root.querySelectorAll(selector)];
}

export function rectOf(element, relativeTo) {
  const rect = element.getBoundingClientRect();
  if (!relativeTo) return rect;
  const base = relativeTo.getBoundingClientRect();
  return { left: rect.left - base.left, top: rect.top - base.top, width: rect.width, height: rect.height, right: rect.right - base.left, bottom: rect.bottom - base.top };
}

export function radiusOf(element) {
  const value = getComputedStyle(element).borderTopLeftRadius;
  return Number.parseFloat(value) || 0;
}
