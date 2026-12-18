import floors from '../data/floors.json';
import puppets from '../data/puppets.json';
import stamps from '../data/stamps.json';
import { createExhibitionPage } from '../pages/exhibition/exhibition.js';
import { createMapPage } from '../pages/map/map.js';
import { createPuppetPage } from '../pages/puppets/puppets.js';
import { createSettingsPage } from '../pages/settings/settings.js';
import { createStampsPage } from '../pages/stamps/stamps.js';

const STAMP_ROOMS = Object.fromEntries(floors.floors.flatMap((floor) => floor.rooms.filter((room) => room.stamp).map((room) => [room.stamp, room.id])));

export function createRoutes({ navigator, island, stampFlow, panorama }) {
  const routes = {
    exhibition(exhibition, fromImage) {
      navigator().push(createExhibitionPage(exhibition, { island, openMap: (room) => routes.map(room) }), { from: fromImage });
    },
    puppets(index, fromImage, tiles = []) {
      navigator().push(createPuppetPage(puppets, index, tiles), { from: fromImage });
    },
    map(room) {
      navigator().push(createMapPage(floors, {
        stamps,
        startRoom: room,
        openStamp: (button, stamp) => stampFlow.open(button, stamp),
        openPanorama: (button, id) => panorama.open(button, id),
      }));
    },
    stamps() {
      navigator().push(createStampsPage(stamps, {
        findStamp(button, stamp) {
          const room = STAMP_ROOMS[stamp.id];
          if (room) routes.map(room);
          else panorama.open(button, 'theatre');
        },
      }));
    },
    settings() {
      navigator().push(createSettingsPage({ island }));
    },
  };
  return routes;
}
