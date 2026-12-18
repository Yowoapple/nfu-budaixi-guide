import { Haptics } from '../core/haptics.js';
import { clamp } from '../motion/math.js';
import { clockLabel } from './player-geometry.js';

const IDLE_MS = 2800;

export function createPlayerControls(root, video, { angle }) {
  const chrome = root.querySelector('[data-player-chrome]');
  const toggle = root.querySelector('[data-player-toggle]');
  const track = root.querySelector('[data-player-track]');
  const fill = root.querySelector('[data-player-fill]');
  const knob = root.querySelector('[data-player-knob]');
  const time = root.querySelector('[data-player-time]');
  const duration = root.querySelector('[data-player-duration]');
  let idleTimer = 0;
  let scrubbing = null;

  function paintTime(seconds = video.currentTime) {
    const total = video.duration || 0;
    const share = total ? clamp(seconds / total, 0, 1) : 0;
    fill.style.transform = `scaleX(${share.toFixed(4)})`;
    knob.style.left = `${(share * 100).toFixed(3)}%`;
    time.textContent = clockLabel(seconds);
    duration.textContent = clockLabel(total);
    track.setAttribute('aria-valuenow', String(Math.round(share * 100)));
  }

  function paintState() {
    const playing = !video.paused && !video.ended;
    root.classList.toggle('is-playing', playing);
    toggle.setAttribute('aria-label', playing ? '暫停' : '播放');
  }

  function wake() {
    chrome.classList.remove('is-idle');
    window.clearTimeout(idleTimer);
    if (!video.paused && !scrubbing) idleTimer = window.setTimeout(() => chrome.classList.add('is-idle'), IDLE_MS);
  }

  function play() {
    if (video.ended) video.currentTime = 0;
    const attempt = video.play();
    if (attempt) attempt.catch(() => paintState());
  }

  function share(event) {
    const box = track.getBoundingClientRect();
    if (angle() === 90) return clamp((event.clientY - box.top) / Math.max(1, box.height), 0, 1);
    return clamp((event.clientX - box.left) / Math.max(1, box.width), 0, 1);
  }

  function seek(event) {
    if (!video.duration) return;
    const seconds = share(event) * video.duration;
    video.currentTime = seconds;
    paintTime(seconds);
  }

  toggle.addEventListener('click', () => {
    Haptics.select();
    if (video.paused || video.ended) play();
    else video.pause();
    wake();
  });

  track.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) return;
    event.preventDefault();
    try {
      track.setPointerCapture(event.pointerId);
    } catch {}
    scrubbing = event.pointerId;
    track.classList.add('is-scrubbing');
    Haptics.tick();
    seek(event);
    wake();
  });

  track.addEventListener('pointermove', (event) => {
    if (event.pointerId === scrubbing) seek(event);
  });

  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => {
    track.addEventListener(name, (event) => {
      if (event.pointerId !== scrubbing) return;
      scrubbing = null;
      track.classList.remove('is-scrubbing');
      wake();
    });
  });

  chrome.addEventListener('click', (event) => {
    if (event.target !== chrome) return;
    if (chrome.classList.contains('is-idle')) wake();
    else if (!video.paused) {
      window.clearTimeout(idleTimer);
      chrome.classList.add('is-idle');
    }
  });

  ['play', 'pause', 'ended'].forEach((name) => video.addEventListener(name, () => {
    paintState();
    wake();
  }));
  video.addEventListener('timeupdate', () => {
    if (!scrubbing) paintTime();
  });
  video.addEventListener('loadedmetadata', () => paintTime());

  return {
    play,
    reset() {
      window.clearTimeout(idleTimer);
      chrome.classList.remove('is-idle');
      paintState();
      paintTime();
    },
    wake,
    stop() {
      window.clearTimeout(idleTimer);
      video.pause();
    },
  };
}
