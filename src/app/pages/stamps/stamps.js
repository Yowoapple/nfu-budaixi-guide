import markup from './stamps.html?raw';
import { mount } from '../../core/dom.js';
import { bus } from '../../core/events.js';
import { Haptics } from '../../core/haptics.js';
import { createScroller } from '../../core/scroller.js';
import { createMotion } from '../../motion/animator.js';
import { Motion } from '../../motion/presets.js';
import { applyImage } from '../../services/images.js';
import { Stamps } from '../../services/stamps.js';
import { hydrateIcons } from '../../ui/icons/icons.js';
import { miniature } from '../../ui/stamp-art/stamp-art.js';
import { createTicket } from '../../ui/ticket/ticket.js';

export function stampProgressText(count, total) {
  if (count >= total) return '全部集滿了，明信片收在下面。';
  if (count === 0) return `館內藏著 ${total} 枚章，在樓層地圖或環景裡找找看。`;
  return `再集 ${total - count} 枚，就能獲得紀念明信片。`;
}

function postcardDate(iso) {
  const date = new Date(iso);
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日，雲林布袋戲館`;
}

export function createStampsPage(stamps, { findStamp }) {
  const holder = document.createElement('div');
  mount(holder, markup);
  hydrateIcons(holder);
  const element = holder.firstElementChild;
  const backdrop = element.querySelector('[data-stamps-backdrop]');
  const leaf = element.querySelector('[data-stamps-leaf]');
  const slots = element.querySelector('[data-stamps-slots]');
  const progress = element.querySelector('[data-stamps-progress]');
  const postcard = element.querySelector('[data-postcard]');
  const ticket = createTicket();
  const slide = createMotion({ x: 0 });
  const pop = createMotion({ p: 0 });
  let collected = {};
  let current = 0;
  let pressing = false;
  let scrollY = 0;

  applyImage(backdrop, 'theatre-stage');
  applyImage(element.querySelector('[data-postcard-art]'), 'stamp-postcard');
  leaf.append(ticket.element);

  slide.onUpdate(({ x }) => {
    ticket.element.style.transform = x ? `translate3d(${x}px, 0, 0) rotate(${x / 25}deg)` : '';
  });

  pop.onUpdate(({ p }) => {
    postcard.style.transform = `translate3d(0, ${(1 - p) * 40}px, 0) scale(${0.9 + 0.1 * p}) rotate(${(1 - p) * -4}deg)`;
    postcard.style.opacity = String(Math.min(1, Math.max(0, p)));
  });

  function paintTicket() {
    const stamp = stamps[current];
    const entry = collected[stamp.id];
    if (pressing && entry) {
      ticket.show({
        stamp,
        entry,
        mode: 'press',
        action: { label: '取消', icon: 'again', run: () => { pressing = false; paintTicket(); } },
        async onCommit(look) {
          pressing = false;
          return Stamps.restamp(stamp.id, look);
        },
      });
    } else if (entry) {
      ticket.show({
        stamp,
        entry,
        mode: 'collected',
        action: { label: '再蓋一次', icon: 'again', run: () => { pressing = true; paintTicket(); } },
      });
    } else {
      ticket.show({
        stamp,
        mode: 'missing',
        action: { label: '去找找', icon: 'map-pin', run: (button) => findStamp(button, stamp) },
      });
    }
  }

  function paintSlots() {
    slots.textContent = '';
    stamps.forEach((stamp, index) => {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'stamps-page__slot';
      slot.dataset.pressable = '0.92';
      slot.setAttribute('aria-current', String(index === current));
      slot.setAttribute('aria-label', `${stamp.title}，${collected[stamp.id] ? '已收集' : '尚未收集'}`);
      slot.append(miniature(stamp, collected[stamp.id]));
      slot.addEventListener('click', () => select(index));
      slots.append(slot);
    });
  }

  function paintPostcard(count) {
    const complete = count >= stamps.length;
    if (complete && postcard.hidden) {
      const last = Object.values(collected).map((entry) => entry.at).sort().at(-1);
      element.querySelector('[data-postcard-date]').textContent = postcardDate(last);
      postcard.hidden = false;
      pop.set({ p: 0 });
      pop.to({ p: 1 }, Motion.spring('soft'));
    } else if (!complete) {
      postcard.hidden = true;
    }
  }

  function select(index) {
    if (index === current) return;
    Haptics.select();
    const direction = Math.sign(index - current);
    current = index;
    pressing = false;
    paintTicket();
    paintSlots();
    slide.set({ x: direction * 24 });
    slide.to({ x: 0 }, Motion.spring('soft'));
  }

  async function render() {
    collected = await Stamps.all();
    const count = stamps.filter((stamp) => collected[stamp.id]).length;
    paintTicket();
    paintSlots();
    progress.textContent = stampProgressText(count, stamps.length);
    paintPostcard(count);
  }

  const off = bus.on('stamps:changed', render);
  createScroller(element.querySelector('[data-scroll]'), {
    onScroll(y) {
      scrollY = y;
      bus.emit('surface:refresh');
    },
  });

  return {
    element,
    surface(scheme) {
      return scrollY > backdrop.offsetHeight * 0.5 ? scheme : 'dark';
    },
    onMount: () => render(),
    destroy: off,
  };
}
