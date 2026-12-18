import { Fx } from './fx-tier.js';
import { buildRefractionMap } from './refraction-map.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const REBUILD_DELAY = 140;
let counter = 0;
let defs = null;

export function supportsRefraction() {
  const brands = navigator.userAgentData && navigator.userAgentData.brands;
  return Boolean(brands && brands.some((entry) => /Chromium/.test(entry.brand)));
}

function ensureDefs() {
  if (defs) return defs;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'sr-only');
  defs = document.createElementNS(SVG_NS, 'defs');
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return defs;
}

function createFilter(id) {
  const filter = document.createElementNS(SVG_NS, 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('x', '0');
  filter.setAttribute('y', '0');
  filter.setAttribute('width', '100%');
  filter.setAttribute('height', '100%');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  filter.innerHTML = '<feFlood flood-color="rgb(128, 128, 128)" result="neutral"/>'
    + '<feImage preserveAspectRatio="none" result="raw"/>'
    + '<feComposite in="raw" in2="neutral" operator="over" result="map"/>'
    + '<feDisplacementMap in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G"/>';
  ensureDefs().appendChild(filter);
  return { filter, image: filter.querySelector('feImage'), displace: filter.querySelector('feDisplacementMap') };
}

export function createGlassLens(holder, { measure, variable, band = 6, strength = 7 }) {
  const id = `lens-${counter += 1}`;
  const parts = createFilter(id);
  let key = '';
  let timer = 0;
  let enabled = false;

  function build() {
    const size = measure();
    if (!size || size.w < 4 || size.h < 4) return false;
    const ratio = window.devicePixelRatio || 1;
    const radii = [size.r, size.r, size.r, size.r];
    const next = `${Math.round(size.w)}x${Math.round(size.h)}:${Math.round(size.r)}:${ratio}`;
    if (next !== key) {
      key = next;
      parts.image.setAttribute('href', buildRefractionMap(size.w, size.h, radii, band, ratio));
      parts.displace.setAttribute('scale', String(strength * ratio));
    }
    return true;
  }

  function sync() {
    const on = Fx.tier === 'full' && supportsRefraction() && build();
    if (on === enabled) return;
    enabled = on;
    if (on) holder.style.setProperty(variable, `url(#${id})`);
    else holder.style.removeProperty(variable);
  }

  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(sync, REBUILD_DELAY);
  }

  Fx.subscribe(sync);
  window.addEventListener('resize', schedule);
  sync();

  return { refresh: schedule };
}
