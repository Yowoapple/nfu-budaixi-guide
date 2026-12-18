import { countdownLabel, openStatus, relativeDay, showStatus } from '../../core/time.js';
import { createOdometer } from '../../ui/odometer/odometer.js';

const REFRESH_MS = 20000;

export function createHomeStatus(root, { museum, show }) {
  const todayTitle = root.querySelector('[data-today-title]');
  const todayDetail = root.querySelector('[data-today-detail]');
  const when = root.querySelector('[data-next-when]');
  const countdown = createOdometer(root.querySelector('[data-next-countdown]'));
  const showLine = root.querySelector('[data-next-show]');
  showLine.textContent = `${show.title} · ${show.venue}`;

  function refresh() {
    const now = new Date();
    const open = openStatus(museum.hours, now);
    todayTitle.textContent = open.title;
    todayDetail.textContent = open.detail;
    const status = showStatus(show, now);
    when.textContent = `${relativeDay(status.start, now)} ${show.time}`;
    countdown.set(status.state === 'live' ? '正在演出' : countdownLabel(status.start.getTime() - now.getTime()));
  }

  refresh();
  window.setInterval(refresh, REFRESH_MS);
  return { refresh };
}
