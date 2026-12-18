import markup from './booking.html?raw';
import { mount } from '../../core/dom.js';
import { Haptics } from '../../core/haptics.js';
import { dateLabel, sessions, weekdayLabel } from '../../core/time.js';
import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';
import { Bookings } from '../../services/bookings.js';
import { createChoice } from '../../ui/choice/choice.js';
import { hydrateIcons } from '../../ui/icons/icons.js';
import { createStepper } from '../../ui/stepper/stepper.js';
import { createSubmitButton } from './submit-button.js';

const DEFAULT_PARTY = 2;
const CLOSE_AFTER_CHECK = 200;

function build(show, now) {
  const holder = document.createElement('div');
  mount(holder, markup);
  hydrateIcons(holder);
  const form = holder.firstElementChild;
  form.querySelector('[data-booking-show]').textContent = `${show.title} · ${show.venue}`;
  const options = sessions(show, now, 2).map((date) => ({
    value: date.toISOString(),
    lines: [`${dateLabel(date)} ${weekdayLabel(date)}`, show.time],
  }));
  return { form, options };
}

function shake(element) {
  const motion = createMotion({ x: 0 });
  motion.onUpdate(({ x }) => {
    element.style.translate = Math.abs(x) < 0.05 ? '' : `${x}px 0`;
  });
  motion.to({ x: 0 }, { response: 0.32, damping: 0.22, velocity: { x: -520 } });
}

export function createBookingFlow({ sheet, island, show }) {
  return {
    open(trigger) {
      const { form, options } = build(show, new Date());
      const choice = createChoice(form.querySelector('[data-booking-sessions]'), { options });
      const stepper = createStepper(form.querySelector('[data-booking-party]'), { min: 1, max: show.maxParty, value: DEFAULT_PARTY, unit: '位' });
      const field = form.querySelector('[data-booking-field]');
      const nameInput = form.querySelector('[data-booking-name]');
      const submit = createSubmitButton(form.querySelector('[data-booking-submit]'));
      let sending = false;

      nameInput.addEventListener('input', () => field.classList.remove('is-invalid'));

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (sending) return;
        const name = nameInput.value.trim();
        if (!name) {
          field.classList.add('is-invalid');
          Haptics.bump();
          shake(field);
          nameInput.focus();
          return;
        }
        sending = true;
        nameInput.blur();
        sheet.lock(true);
        const morph = submit.busy();
        const booking = await Bookings.create({ showId: show.id, start: choice.value, party: stepper.value, name });
        await morph;
        await submit.done();
        await new Promise((resolve) => window.setTimeout(resolve, Motion.reduced ? 0 : CLOSE_AFTER_CHECK));
        sheet.lock(false);
        sheet.close();
        const start = new Date(booking.start);
        island.success({ title: '預約完成', detail: `${weekdayLabel(start)} ${show.time} · ${booking.party} 位 · ${booking.id}` });
      });

      sheet.open({ from: trigger, label: trigger.textContent.trim(), content: form });
      window.requestAnimationFrame(() => choice.layout());
    },
  };
}
