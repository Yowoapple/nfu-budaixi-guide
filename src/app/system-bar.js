import { MESSAGES, post } from '../shared/channel.js';
import { env } from './env.js';

const BAR_COLORS = { dark: '#0b0b0d', light: '#f7f1e4', paper: '#fdf6e6' };
let current = null;
let islandOpen = false;
let paper = true;

function paintThemeColor() {
  if (env.embedded) return;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', BAR_COLORS[paper ? 'paper' : current] || BAR_COLORS.paper);
}

export function releasePaperBar() {
  paper = false;
  paintThemeColor();
}

function announce() {
  if (!env.embedded) return;
  if (current) post(window.parent, MESSAGES.tone, { surface: current });
  post(window.parent, MESSAGES.island, { open: islandOpen });
}

export function setStatusSurface(surface) {
  if (surface === current) return;
  current = surface;
  paintThemeColor();
  if (env.embedded) post(window.parent, MESSAGES.tone, { surface });
}

export function setIslandOpen(open) {
  if (open === islandOpen) return;
  islandOpen = open;
  if (env.embedded) post(window.parent, MESSAGES.island, { open });
}

export function announceStatusSurface() {
  announce();
}
