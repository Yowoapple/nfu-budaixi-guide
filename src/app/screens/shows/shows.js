import { createScroller } from '../../core/scroller.js';
import { countdownLabel, dateLabel, sessions, weekdayLabel } from '../../core/time.js';
import { applyImage } from '../../services/images.js';
import { icon } from '../../ui/icons/icons.js';

export function createShows(root, { show, booking, onScroll }) {
  root.querySelector('[data-show-title]').textContent = show.title;
  root.querySelector('[data-show-venue]').textContent = show.venue;
  root.querySelector('[data-show-summary]').textContent = show.summary;
  applyImage(root.querySelector('[data-show-image]'), show.image);

  const list = root.querySelector('[data-show-sessions]');

  function renderSessions() {
    const now = new Date();
    list.textContent = '';
    sessions(show, now, 4).forEach((date) => {
      const row = document.createElement('li');
      row.className = 'info-list__row shows__session';
      row.innerHTML = `${icon('clock')}<span class="shows__session-text"><span class="shows__session-when"></span><span class="shows__session-left"></span></span>`;
      row.querySelector('.shows__session-when').textContent = `${dateLabel(date)} ${weekdayLabel(date)} ${show.time}`;
      row.querySelector('.shows__session-left').textContent = countdownLabel(date.getTime() - now.getTime());
      list.append(row);
    });
  }

  renderSessions();
  window.setInterval(renderSessions, 60000);

  root.querySelector('[data-book]').addEventListener('click', (event) => booking.open(event.currentTarget));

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
