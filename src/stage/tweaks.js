import { SCHEMES } from '../shared/look-options.js';

function optionButton({ id, label }, selected) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tweaks__option';
  button.dataset.value = id;
  button.setAttribute('aria-pressed', String(id === selected));
  const text = document.createElement('span');
  text.className = 'tweaks__label';
  text.textContent = label;
  button.append(text);
  return button;
}

function section(title, options, selected) {
  const wrap = document.createElement('section');
  wrap.className = 'tweaks__section';
  const heading = document.createElement('h2');
  heading.className = 'tweaks__heading';
  heading.textContent = title;
  const list = document.createElement('div');
  list.className = 'tweaks__options';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', title);
  options.forEach((option) => list.append(optionButton(option, selected)));
  wrap.append(heading, list);
  return wrap;
}

export function createTweaks({ panel, toggle, look, onChange, onReplay }) {
  let state = { ...look };

  const replay = document.createElement('button');
  replay.type = 'button';
  replay.className = 'tweaks__action';
  replay.textContent = '重播開啟畫面';

  panel.append(section('外觀', SCHEMES, state.scheme), replay);

  function sync() {
    panel.querySelectorAll('.tweaks__option').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.value === state.scheme));
    });
  }

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) panel.dataset.state = 'entering';
    window.requestAnimationFrame(() => {
      if (open) panel.dataset.state = 'open';
    });
  }

  panel.addEventListener('click', (event) => {
    const option = event.target.closest('.tweaks__option');
    if (!option) return;
    state = { ...state, scheme: option.dataset.value };
    sync();
    onChange(state);
  });

  replay.addEventListener('click', () => onReplay());
  toggle.addEventListener('click', () => setOpen(panel.hidden));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (panel.hidden) return;
    if (panel.contains(event.target) || toggle.contains(event.target)) return;
    setOpen(false);
  });

  return {
    update(next) {
      state = { ...next };
      sync();
    },
  };
}
