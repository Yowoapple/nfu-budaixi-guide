import markup from './ticket.html?raw';
import { mount } from '../../core/dom.js';
import { sourceFor } from '../../services/images.js';
import { hydrateIcons, icon } from '../icons/icons.js';
import { printSource } from '../stamp-art/stamp-art.js';
import { applyGrain } from './grain.js';
import { attachPress } from './press.js';

const NOTES = { missing: '尚未收集', press: '按住木章，蓋下印記', collected: '' };

function dottedDate(iso) {
  const date = new Date(iso);
  const parts = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0'));
  return { value: parts.join('-'), text: parts.join(' . ') };
}

function freshLook() {
  return { tilt: Math.round((Math.random() * 10 - 5) * 10) / 10, offset: Math.floor(Math.random() * 180) };
}

export function createTicket() {
  const holder = document.createElement('div');
  mount(holder, markup);
  hydrateIcons(holder);
  const element = holder.firstElementChild;
  const find = (name) => element.querySelector(`[data-ticket-${name}]`);
  const plate = find('plate');
  const mark = find('mark');
  const print = find('print');
  const block = find('block');
  const clue = find('clue');
  const date = find('date');
  const note = find('note');
  const action = find('action');
  let current = { stamp: null, mode: null, onCommit: null, run: null };
  let lifting = false;

  applyGrain(element);
  find('block-art').src = sourceFor('stamp-block');

  function paintMark(entry) {
    mark.style.setProperty('--tilt', `${entry.tilt || 0}deg`);
    mark.style.setProperty('--offset', `${entry.offset || 0}px`);
  }

  function paintDate(entry) {
    const day = dottedDate(entry.at);
    date.dateTime = day.value;
    date.textContent = day.text;
  }

  function setAction(next) {
    current.run = next ? next.run : null;
    action.hidden = !next;
    if (!next) return;
    find('action-icon').innerHTML = icon(next.icon);
    find('action-label').textContent = next.label;
  }

  function paintMode(mode, { keepBlock = false } = {}) {
    mark.hidden = mode !== 'collected';
    if (!keepBlock) block.hidden = mode !== 'press';
    clue.hidden = mode !== 'missing';
    date.hidden = mode !== 'collected';
    note.textContent = NOTES[mode];
    note.hidden = !NOTES[mode];
    element.dataset.mode = mode;
  }

  const resetPress = attachPress(block, plate, () => {
    const look = freshLook();
    const commit = current.onCommit;
    lifting = true;
    paintMark(look);
    paintDate({ at: current.entry?.at || new Date().toISOString() });
    paintMode('collected', { keepBlock: true });
    current.mode = 'collected';
    current.onCommit = null;
    Promise.resolve(commit?.(look)).then((entry) => {
      if (entry) paintDate(entry);
    });
  }, () => {
    lifting = false;
  });

  action.addEventListener('click', () => current.run?.(action));

  return {
    element,
    show({ stamp, entry, mode, action: next, onCommit }) {
      if (lifting && mode === 'collected' && current.stamp?.id === stamp.id) {
        if (entry) paintDate(entry);
        setAction(next);
        return;
      }
      lifting = false;
      resetPress();
      current = { stamp, entry, mode, onCommit, run: null };
      element.querySelector('[data-ticket-name]').textContent = stamp.title;
      print.src = printSource(stamp.id);
      print.alt = `${stamp.title}紀念章`;
      find('where').textContent = stamp.where;
      if (entry) {
        paintMark(entry);
        paintDate(entry);
      }
      paintMode(mode);
      setAction(next);
    },
  };
}
