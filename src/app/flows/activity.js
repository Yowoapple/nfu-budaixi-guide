import { bus } from '../core/events.js';
import { countdownLabel, weekdayLabel } from '../core/time.js';
import { Bookings } from '../services/bookings.js';

function shortCountdown(ms) {
  return countdownLabel(ms).replace(/^還有 /, '');
}

export function connectBookingActivity({ island, shows }) {
  async function refresh() {
    const [next] = await Bookings.upcoming();
    if (!next) return island.setActivity(null);
    const show = shows.find((item) => item.id === next.showId) || shows[0];
    const start = new Date(next.start);
    island.setActivity({
      icon: 'ticket-fill',
      title: `${weekdayLabel(start)} ${show.time} ${show.title}`,
      text: () => shortCountdown(start.getTime() - Date.now()),
      detail: () => `${next.party} 位 · ${countdownLabel(start.getTime() - Date.now())}`,
    });
  }

  bus.on('bookings:changed', refresh);
  refresh();
}
