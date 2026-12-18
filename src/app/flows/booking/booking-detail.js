import { dateLabel, weekdayLabel } from '../../core/time.js';
import { Bookings } from '../../services/bookings.js';
import { createConfirm } from '../../ui/confirm/confirm.js';

export async function cancelWithUndo(booking, island) {
  const removed = await Bookings.cancel(booking.id);
  island.notice({
    icon: 'ticket',
    text: '已取消預約',
    action: { label: '復原', run: () => removed && Bookings.restore(removed) },
  });
}

export function createBookingDetail({ sheet, island, shows }) {
  return {
    open(trigger, booking) {
      const show = shows.find((item) => item.id === booking.showId) || shows[0];
      const start = new Date(booking.start);
      const content = document.createElement('div');
      content.className = 'booking-detail';
      content.innerHTML = '<p class="booking-detail__when"></p><ul class="info-list"><li class="info-list__row booking-detail__row"></li><li class="info-list__row booking-detail__row"></li><li class="info-list__row booking-detail__row"></li></ul><div data-booking-cancel></div>';
      content.querySelector('.booking-detail__when').textContent = `${dateLabel(start)} ${weekdayLabel(start)} ${show.time}`;
      const rows = content.querySelectorAll('.booking-detail__row');
      [['節目', `${show.title} · ${show.venue}`], ['人數', `${booking.party} 位 · ${booking.name}`], ['預約編號', booking.id]].forEach(([label, value], index) => {
        rows[index].innerHTML = '<span class="booking-detail__label"></span><span class="booking-detail__value"></span>';
        rows[index].querySelector('.booking-detail__label').textContent = label;
        rows[index].querySelector('.booking-detail__value').textContent = value;
      });
      createConfirm(content.querySelector('[data-booking-cancel]'), {
        label: '取消預約',
        confirmLabel: '確定取消',
        keepLabel: '保留',
        async onConfirm() {
          sheet.close();
          await cancelWithUndo(booking, island);
        },
      });
      sheet.open({ from: trigger, label: '', content, ghost: false });
    },
  };
}
