import markup from './settings.html?raw';
import { SCHEMES } from '../../../shared/look-options.js';
import { applyLook, readLook, writeLook } from '../../../shared/look.js';
import { mount } from '../../core/dom.js';
import { createScroller } from '../../core/scroller.js';
import { applySource } from '../../services/images.js';
import { clearAllData } from '../../services/reset.js';
import { Settings } from '../../services/settings.js';
import { createChoice } from '../../ui/choice/choice.js';
import { createConfirm } from '../../ui/confirm/confirm.js';
import { hydrateIcons } from '../../ui/icons/icons.js';
import { createSwitch } from '../../ui/switch/switch.js';

export function createSettingsPage({ island }) {
  const holder = document.createElement('div');
  mount(holder, markup);
  hydrateIcons(holder);
  const element = holder.firstElementChild;

  const scheme = createChoice(element.querySelector('[data-settings-scheme]'), {
    options: SCHEMES.map((item) => ({ value: item.id, lines: [item.label] })),
    value: readLook().scheme,
    onChange(value) {
      applyLook(document.documentElement, writeLook({ scheme: value }));
      paintLogo();
    },
  });

  createSwitch(element.querySelector('[data-settings-haptics]'), {
    value: Settings.haptics,
    onChange(on) {
      Settings.haptics = on;
    },
  });

  createConfirm(element.querySelector('[data-settings-clear]'), {
    label: '清除所有資料',
    confirmLabel: '確定清除',
    keepLabel: '保留',
    async onConfirm() {
      await clearAllData();
      island.notice({ icon: 'trash', text: '資料已清除' });
    },
  });

  applySource(element.querySelector('[data-about-art]'), 'brand-illustration-cutout');

  const logo = element.querySelector('[data-about-logo]');
  function paintLogo() {
    const dark = document.documentElement.dataset.scheme === 'dark';
    logo.src = `${import.meta.env.BASE_URL}brand/${dark ? 'nfu-logo-light' : 'nfu-logo'}.svg`;
  }
  paintLogo();

  createScroller(element.querySelector('[data-scroll]'));

  return {
    element,
    surface(value) {
      return value;
    },
    onMount() {
      scheme.layout();
    },
  };
}
