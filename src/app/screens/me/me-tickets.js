import { countdownLabel, dateLabel, weekdayLabel } from '../../core/time.js';
import { createSwipeRow } from '../../ui/swipe-row/swipe-row.js';

export function ticketRow(booking, show, { onOpen, onCancel }) {
  const start = new Date(booking.start);
  const row = document.createElement('div');
  row.className = 'swipe-row';
  row.dataset.booking = booking.id;
  row.innerHTML = '<button class="swipe-row__action" type="button" aria-label="取消預約"><span class="swipe-row__action-label">取消預約</span></button><article class="swipe-row__content me-ticket" role="button" tabindex="0"><p class="me-ticket__when"></p><p class="me-ticket__line"></p><p class="me-ticket__line me-ticket__line--soft"></p><p class="me-ticket__code"></p></article>';
  const content = row.querySelector('.me-ticket');
  content.querySelector('.me-ticket__when').textContent = `${dateLabel(start)} ${weekdayLabel(start)} ${show.time}`;
  const lines = content.querySelectorAll('.me-ticket__line');
  lines[0].textContent = `${show.title} · ${booking.party} 位`;
  lines[1].textContent = countdownLabel(start.getTime() - Date.now());
  content.querySelector('.me-ticket__code').textContent = booking.id;
  content.setAttribute('aria-label', `${dateLabel(start)} ${show.title} ${booking.party} 位`);
  const swipe = createSwipeRow(row, { content, action: row.querySelector('.swipe-row__action'), onCommit: () => onCancel(booking) });
  content.addEventListener('click', () => {
    if (swipe.open) return swipe.close();
    onOpen(content, booking);
  });
  content.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') onOpen(content, booking);
  });
  return row;
}
