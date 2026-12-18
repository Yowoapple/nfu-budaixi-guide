import { MESSAGES, listen, post } from '../shared/channel.js';
import { applyLook, readLook, watchLook, writeLook } from '../shared/look.js';
import { fitDevice } from './fit.js';
import { setSurface, startClock } from './status-bar.js';
import { createTweaks } from './tweaks.js';

const root = document.documentElement;
const frame = document.querySelector('[data-app-frame]');
const surfaceNodes = [document.querySelector('[data-status-bar]'), document.querySelector('[data-gesture]')];

applyLook(root);
fitDevice(document.querySelector('[data-device]'));
startClock(document.querySelector('[data-clock]'));

const tweaks = createTweaks({
  panel: document.querySelector('[data-tweaks]'),
  toggle: document.querySelector('[data-tweaks-toggle]'),
  look: readLook(),
  onChange: (next) => applyLook(root, writeLook(next)),
  onReplay: () => post(frame.contentWindow, MESSAGES.replaySplash),
});

watchLook((look) => {
  applyLook(root, look);
  tweaks.update(look);
});

listen(MESSAGES.tone, ({ surface }) => setSurface(surfaceNodes, surface));
listen(MESSAGES.island, ({ open }) => {
  document.querySelector('[data-status-bar]').classList.toggle('is-covered', Boolean(open));
});
frame.addEventListener('load', () => post(frame.contentWindow, MESSAGES.hello));
