import arrowLeft from '@phosphor-icons/core/assets/regular/arrow-left.svg?raw';
import arrowRight from '@phosphor-icons/core/assets/regular/arrow-right.svg?raw';
import arrowOut from '@phosphor-icons/core/assets/regular/arrow-square-out.svg?raw';
import again from '@phosphor-icons/core/assets/regular/arrow-counter-clockwise.svg?raw';
import envelope from '@phosphor-icons/core/assets/regular/envelope-simple.svg?raw';
import play from '@phosphor-icons/core/assets/fill/play-fill.svg?raw';
import pause from '@phosphor-icons/core/assets/fill/pause-fill.svg?raw';
import bookOpen from '@phosphor-icons/core/assets/regular/book-open.svg?raw';
import footprints from '@phosphor-icons/core/assets/regular/footprints.svg?raw';
import gear from '@phosphor-icons/core/assets/regular/gear.svg?raw';
import mapTrifold from '@phosphor-icons/core/assets/regular/map-trifold.svg?raw';
import seal from '@phosphor-icons/core/assets/regular/seal.svg?raw';
import sealCheck from '@phosphor-icons/core/assets/regular/seal-check.svg?raw';
import trash from '@phosphor-icons/core/assets/regular/trash.svg?raw';
import vibrateIcon from '@phosphor-icons/core/assets/regular/vibrate.svg?raw';
import caretRight from '@phosphor-icons/core/assets/regular/caret-right.svg?raw';
import check from '@phosphor-icons/core/assets/bold/check-bold.svg?raw';
import clock from '@phosphor-icons/core/assets/regular/clock.svg?raw';
import compass from '@phosphor-icons/core/assets/regular/compass.svg?raw';
import compassFill from '@phosphor-icons/core/assets/fill/compass-fill.svg?raw';
import deviceRotate from '@phosphor-icons/core/assets/regular/device-rotate.svg?raw';
import globe from '@phosphor-icons/core/assets/regular/globe-hemisphere-west.svg?raw';
import handSwipe from '@phosphor-icons/core/assets/regular/hand-swipe-right.svg?raw';
import heart from '@phosphor-icons/core/assets/regular/heart.svg?raw';
import heartFill from '@phosphor-icons/core/assets/fill/heart-fill.svg?raw';
import house from '@phosphor-icons/core/assets/regular/house.svg?raw';
import houseFill from '@phosphor-icons/core/assets/fill/house-fill.svg?raw';
import mapPin from '@phosphor-icons/core/assets/regular/map-pin.svg?raw';
import minus from '@phosphor-icons/core/assets/bold/minus-bold.svg?raw';
import plus from '@phosphor-icons/core/assets/bold/plus-bold.svg?raw';
import ticket from '@phosphor-icons/core/assets/regular/ticket.svg?raw';
import ticketFill from '@phosphor-icons/core/assets/fill/ticket-fill.svg?raw';
import user from '@phosphor-icons/core/assets/regular/user-circle.svg?raw';
import userFill from '@phosphor-icons/core/assets/fill/user-circle-fill.svg?raw';
import close from '@phosphor-icons/core/assets/bold/x-bold.svg?raw';

const ICONS = {
  'arrow-left': arrowLeft,
  'arrow-right': arrowRight,
  'arrow-out': arrowOut,
  again,
  envelope,
  play,
  pause,
  'book-open': bookOpen,
  footprints,
  gear,
  'map-trifold': mapTrifold,
  seal,
  'seal-check': sealCheck,
  trash,
  vibrate: vibrateIcon,
  'caret-right': caretRight,
  check,
  clock,
  close,
  compass,
  'compass-fill': compassFill,
  'device-rotate': deviceRotate,
  globe,
  'hand-swipe': handSwipe,
  heart,
  'heart-fill': heartFill,
  house,
  'house-fill': houseFill,
  'map-pin': mapPin,
  minus,
  plus,
  ticket,
  'ticket-fill': ticketFill,
  user,
  'user-fill': userFill,
};

export function icon(name, className = 'icon') {
  const svg = ICONS[name];
  if (!svg) return '';
  return svg.replace('<svg ', `<svg class="${className}" aria-hidden="true" focusable="false" `);
}

export function hydrateIcons(root) {
  root.querySelectorAll('i[data-icon]').forEach((slot) => {
    const template = document.createElement('template');
    template.innerHTML = icon(slot.dataset.icon, ['icon', slot.className].filter(Boolean).join(' '));
    const svg = template.content.firstElementChild;
    if (svg) slot.replaceWith(svg);
  });
}
