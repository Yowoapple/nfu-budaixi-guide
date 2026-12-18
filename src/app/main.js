import { MESSAGES, listen } from '../shared/channel.js';
import { applyLook, watchLook } from '../shared/look.js';
import { mount } from './core/dom.js';
import { bus } from './core/events.js';
import exhibitions from './data/exhibitions.json';
import floors from './data/floors.json';
import museum from './data/museum.json';
import panoramas from './data/panoramas.json';
import places from './data/places.json';
import puppets from './data/puppets.json';
import shows from './data/shows.json';
import stamps from './data/stamps.json';
import { markDeviceFrame, shouldOpenStage, stageUrl } from './env.js';
import { connectBookingActivity } from './flows/activity.js';
import { createBookingDetail } from './flows/booking/booking-detail.js';
import { createBookingFlow } from './flows/booking/booking.js';
import { createStampFlow } from './flows/stamp/stamp-pad.js';
import { Fx } from './fx/fx-tier.js';
import { createNavigator } from './nav/navigator.js';
import { createRoutes } from './nav/routes.js';
import panoramaMarkup from './panorama/panorama.html?raw';
import { createPanorama } from './panorama/panorama.js';
import playerMarkup from './player/player.html?raw';
import { createPlayer } from './player/player.js';
import guideMarkup from './screens/guide/guide.html?raw';
import { createGuide } from './screens/guide/guide.js';
import homeMarkup from './screens/home/home.html?raw';
import { createHome } from './screens/home/home.js';
import meMarkup from './screens/me/me.html?raw';
import { createMe } from './screens/me/me.js';
import showsMarkup from './screens/shows/shows.html?raw';
import { createShows } from './screens/shows/shows.js';
import { loadImages } from './services/images.js';
import { createShell } from './shell/shell.js';
import { createSplash } from './splash/splash.js';
import { registerServiceWorker } from './pwa.js';
import { announceStatusSurface, releasePaperBar } from './system-bar.js';
import { hydrateIcons } from './ui/icons/icons.js';
import islandMarkup from './ui/island/island.html?raw';
import { createIsland } from './ui/island/island.js';
import { enablePressables } from './ui/pressable/pressable.js';
import sheetMarkup from './ui/sheet/sheet.html?raw';
import { createSheet } from './ui/sheet/sheet.js';
import tabBarMarkup from './ui/tab-bar/tab-bar.html?raw';
import { createTabBar } from './ui/tab-bar/tab-bar.js';

async function boot() {
  const root = document.documentElement;
  const app = document.querySelector('[data-app]');
  const screensRoot = app.querySelector('[data-screens]');
  markDeviceFrame(root);
  applyLook(root);
  watchLook((look) => applyLook(root, look));
  Fx.boot();
  enablePressables(app);

  let onCurtain = () => {};
  registerServiceWorker();
  const splash = createSplash(app.querySelector('[data-splash]'), { onProgress: (p) => onCurtain(p), onLifted: releasePaperBar });
  splash.play();
  listen(MESSAGES.replaySplash, () => splash.play());
  listen(MESSAGES.hello, () => announceStatusSurface());

  await loadImages();

  [homeMarkup, showsMarkup, guideMarkup, meMarkup].forEach((markup) => mount(screensRoot, markup));
  [tabBarMarkup, sheetMarkup, panoramaMarkup, playerMarkup, islandMarkup].forEach((markup) => mount(app, markup));
  app.append(app.querySelector('[data-splash]'));
  hydrateIcons(app);

  const sheetLayer = app.querySelector('[data-sheet-layer]');
  sheetLayer.hidden = true;
  const island = createIsland(app.querySelector('[data-island]'));
  const sheet = createSheet(sheetLayer);
  const show = shows[0];
  const booking = createBookingFlow({ sheet, island, show });
  const bookingDetail = createBookingDetail({ sheet, island, shows });
  const stampFlow = createStampFlow({ sheet, island });

  let shell = null;
  const panorama = createPanorama(app.querySelector('[data-pano]'), {
    data: panoramas,
    island,
    stamps,
    onStamp: (button, stamp) => stampFlow.open(button, stamp),
    onClosed: () => shell?.setOverlay(false),
  });
  const openPanorama = panorama.open;
  panorama.open = (trigger, id) => {
    shell.setOverlay(true);
    return openPanorama(trigger, id, { restore: () => shell.refreshSurface() });
  };

  const player = createPlayer(app.querySelector('[data-player]'), { onClosed: () => shell?.setOverlay(false) });
  const openPlayer = player.open;
  player.open = (trigger, heroVideo, options = {}) => {
    shell.setOverlay(true);
    return openPlayer(trigger, heroVideo, { ...options, restore: () => shell.refreshSurface() });
  };

  const navigators = {};
  const routes = createRoutes({ navigator: () => navigators[shell.current], island, stampFlow, panorama });
  const scrollTo = (name) => (y) => shell?.handleScroll(name, y);
  const screen = (name) => screensRoot.querySelector(`[data-screen="${name}"]`);
  const screens = {
    home: createHome(screen('home'), { museum, show, exhibition: exhibitions[0], booking, panorama, player, island, routes, onScroll: scrollTo('home') }),
    shows: createShows(screen('shows'), { show, booking, onScroll: scrollTo('shows') }),
    guide: createGuide(screen('guide'), { museum, panorama, floors, puppets, places, routes, onScroll: scrollTo('guide') }),
    me: createMe(screen('me'), { shows, exhibitions, stamps, island, bookingDetail, routes, onScroll: scrollTo('me') }),
  };
  Object.entries(screens).forEach(([name, item]) => {
    navigators[name] = createNavigator(item.element, item.layers, { onChange: () => bus.emit('surface:refresh') });
  });

  const tabBar = createTabBar(app.querySelector('[data-tab-bar]'), { onSelect: (name) => shell.show(name) });
  shell = createShell({ screensRoot, screens, tabBar, navigators });

  onCurtain = (p) => shell.reveal(p);
  shell.reveal(splash.progress);

  connectBookingActivity({ island, shows });
}

if (shouldOpenStage()) {
  window.location.replace(stageUrl());
} else {
  boot();
}
