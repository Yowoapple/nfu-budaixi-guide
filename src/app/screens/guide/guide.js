import { createScroller } from '../../core/scroller.js';
import { applyImage } from '../../services/images.js';
import { renderMapPreview, renderPlaces, renderPuppets } from './guide-sections.js';

const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

function openExternal(url) {
  window.open(url, '_blank', 'noopener');
}

export function createGuide(root, { museum, panorama, floors, puppets, places, routes, onScroll }) {
  const panoButton = root.querySelector('[data-guide-pano]');
  applyImage(root.querySelector('[data-guide-pano-image]'), 'pano-theatre');
  applyImage(root.querySelector('[data-guide-art]'), 'building-arch');
  root.querySelector('[data-guide-pano-section]').hidden = !panorama.available;

  const { building, hours } = museum;
  root.querySelector('[data-guide-story]').textContent = `${building.built} 年落成的${building.former}，戰後做為警察局使用，${building.reopened} 年整修後以布袋戲館重新開門。紅磚、洗石子與拱門入口，都是當年留下的樣子。`;
  root.querySelector('[data-guide-address]').textContent = museum.address;
  root.querySelector('[data-guide-hours]').textContent = `${hours.open} 到 ${hours.close}，每週${hours.closedWeekdays.map((day) => WEEKDAY_NAMES[day]).join('、')}休館`;
  root.querySelector('[data-guide-admission]').textContent = museum.admission;

  renderMapPreview(root.querySelector('[data-guide-map-preview]'), floors);
  renderPuppets(root.querySelector('[data-guide-puppets]'), puppets, (index, image, images) => routes.puppets(index, image, images));
  renderPlaces(root.querySelector('[data-guide-places]'), places, openExternal);

  panoButton.addEventListener('click', () => panorama.open(panoButton, 'theatre'));
  root.querySelector('[data-guide-map]').addEventListener('click', () => routes.map());

  const scrollEl = root.querySelector('[data-scroll]');
  const scroller = createScroller(scrollEl, { onScroll });

  return {
    element: root,
    scroller,
    layers: [scrollEl],
    surface(scheme) {
      return scheme;
    },
    setVisible() {},
  };
}
