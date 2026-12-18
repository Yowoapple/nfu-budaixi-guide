import { goBack, pushBack } from '../core/back-stack.js';
import { Haptics } from '../core/haptics.js';
import { coverFade } from './reveal-fade.js';
import { createMotion } from '../motion/animator.js';
import { clamp, lerp } from '../motion/math.js';
import { Motion } from '../motion/presets.js';
import { bus } from '../core/events.js';
import { Stamps } from '../services/stamps.js';
import { setStatusSurface } from '../system-bar.js';
import { icon } from '../ui/icons/icons.js';
import { createCamera } from './camera.js';
import { createPanoramaControls } from './controls.js';
import { createGyro, hasOrientationApi } from './gyro.js';
import { createHotspots } from './hotspots.js';
import { createRenderer } from './renderer.js';
import { availableScenes } from './scenes.js';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

export function createPanorama(root, { data, island, onClosed, stamps = [], onStamp }) {
  const canvas = root.querySelector('[data-pano-canvas]');
  const title = root.querySelector('[data-pano-title]');
  const hint = root.querySelector('[data-pano-hint]');
  const scenesBar = root.querySelector('[data-pano-scenes]');
  const gyroButton = root.querySelector('[data-pano-gyro]');
  const renderer = createRenderer(canvas);
  const stampButton = root.querySelector('[data-hotspot-action]');
  const cover = root.querySelector('[data-pano-cover]');
  let stampTarget = null;
  let lastSpot = null;
  bus.on('stamps:changed', () => {
    if (lastSpot) fillStamp(lastSpot);
  });
  async function fillStamp(spot) {
    lastSpot = spot;
    stampTarget = stamps.find((item) => item.id === spot.stamp) || null;
    stampButton.hidden = !stampTarget;
    if (!stampTarget) return;
    const done = await Stamps.has(stampTarget.id);
    stampButton.innerHTML = icon(done ? 'seal-check' : 'seal');
    stampButton.append(done ? '已蓋章' : '蓋章');
  }
  const hotspots = createHotspots(root.querySelector('[data-pano-pins]'), root.querySelector('[data-pano-card]'), {
    onFill: fillStamp,
  });
  stampButton.addEventListener('click', () => {
    if (stampTarget) onStamp?.(stampButton, stampTarget);
  });
  const reveal = createMotion({ p: 0 });
  let scenes = [];
  let current = null;
  let source = null;
  let from = null;
  let isOpen = false;
  let backPushed = false;
  let restoreSurface = null;

  const camera = createCamera({
    onChange(view) {
      if (renderer && current) renderer.render(view);
      hotspots.update(view);
    },
  });

  const gyro = createGyro(camera);
  gyroButton.hidden = !hasOrientationApi() || !window.matchMedia('(pointer: coarse)').matches;

  createPanoramaControls(canvas, camera, {
    onFirstMove() {
      hint.classList.add('is-gone');
    },
    onTap() {
      if (hotspots.isOpen) hotspots.close();
    },
  });

  reveal.onUpdate(({ p }) => {
    const box = root.getBoundingClientRect();
    const k = clamp(p, 0, 1.1);
    if (from) {
      const top = lerp(from.top - box.top, 0, k);
      const left = lerp(from.left - box.left, 0, k);
      const right = lerp(box.right - from.right, 0, k);
      const bottom = lerp(box.bottom - from.bottom, 0, k);
      const radius = lerp(from.radius, 0, clamp(p, 0, 1));
      const f = (v) => `${Math.max(0, v).toFixed(2)}px`;
      root.style.clipPath = `inset(${f(top)} ${f(right)} ${f(bottom)} ${f(left)} round ${f(radius)})`;
      root.style.opacity = coverFade.root(p).toFixed(3);
      if (!cover.hidden) {
        Object.assign(cover.style, {
          left: `${Math.max(0, left)}px`,
          top: `${Math.max(0, top)}px`,
          width: `${Math.max(1, box.width - Math.max(0, left) - Math.max(0, right))}px`,
          height: `${Math.max(1, box.height - Math.max(0, top) - Math.max(0, bottom))}px`,
          opacity: coverFade.image(p).toFixed(3),
        });
      }
    } else {
      root.style.clipPath = '';
      root.style.opacity = String(clamp(p, 0, 1));
    }
    root.style.setProperty('--pano-ui', clamp((p - 0.6) * 2.5, 0, 1).toFixed(3));
  });

  function prepareCover(trigger) {
    const image = trigger.matches('img') ? trigger : trigger.querySelector('img');
    const src = image?.currentSrc || image?.src;
    cover.hidden = !src;
    if (!src) return;
    cover.src = src;
    cover.style.objectPosition = getComputedStyle(image).objectPosition;
  }

  function resize() {
    if (!isOpen) return;
    camera.setAspect(canvas.clientWidth / Math.max(1, canvas.clientHeight));
  }

  window.addEventListener('resize', resize);

  function renderScenesBar() {
    scenesBar.textContent = '';
    scenesBar.hidden = scenes.length < 2;
    scenes.forEach((scene) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pano__scene';
      button.dataset.pressable = '0.94';
      button.textContent = scene.title;
      button.setAttribute('aria-pressed', String(scene.id === current?.id));
      button.addEventListener('click', () => show(scene.id).catch(() => island.notice({ icon: 'globe', text: '這個場景暫時打不開' })));
      scenesBar.append(button);
    });
  }

  async function show(id) {
    const scene = scenes.find((item) => item.id === id) || scenes[0];
    if (!scene || !renderer) return;
    const image = await loadImage(scene.src);
    current = scene;
    renderer.setImage(image, scene.span, scene.wrap);
    camera.configure({ span: scene.span, wrap: scene.wrap, fov: scene.fov, range: scene.range });
    camera.setAspect(canvas.clientWidth / Math.max(1, canvas.clientHeight));
    title.textContent = scene.title;
    hotspots.set(scene.hotspots || []);
    camera.setGyro({ yaw: 0, pitch: 0 });
    scenesBar.querySelectorAll('.pano__scene').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.textContent === scene.title));
    });
    Haptics.select();
  }

  function settleClosed() {
    isOpen = false;
    gyro.stop();
    gyroButton.setAttribute('aria-pressed', 'false');
    hotspots.close();
    if (source) {
      const rect = source.getBoundingClientRect();
      from = { top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom, radius: from?.radius ?? 26 };
    }
    reveal.to({ p: 0 }, Motion.spring('sheetClose')).then((done) => {
      if (!done) return;
      root.hidden = true;
      camera.stop();
      if (restoreSurface) restoreSurface();
      onClosed?.();
    });
  }

  function requestClose() {
    if (!isOpen) return;
    if (backPushed) goBack();
    else settleClosed();
  }

  root.querySelector('[data-pano-close]').addEventListener('click', requestClose);
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') requestClose();
  });

  gyroButton.addEventListener('click', async () => {
    if (gyro.active) {
      gyro.stop();
      gyroButton.setAttribute('aria-pressed', 'false');
      return;
    }
    const ok = await gyro.start();
    gyroButton.setAttribute('aria-pressed', String(ok));
    if (!ok) island.notice({ icon: 'device-rotate', text: '這台裝置沒有方向感測器' });
  });

  return {
    get available() {
      scenes = availableScenes(data);
      return scenes.length > 0;
    },
    async open(trigger, sceneId, { restore } = {}) {
      scenes = availableScenes(data);
      if (!scenes.length || !renderer) {
        island.notice({ icon: 'globe', text: '環景暫時打不開，稍後再試試' });
        return;
      }
      if (!root.hidden && !isOpen && source === trigger) {
        isOpen = true;
        reveal.to({ p: 1 }, Motion.spring('sheet'));
        pushBack(() => {
          backPushed = false;
          settleClosed();
        });
        backPushed = true;
        return;
      }
      source = trigger;
      restoreSurface = restore || null;
      const rect = trigger.getBoundingClientRect();
      from = { top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom, radius: Number.parseFloat(getComputedStyle(trigger).borderTopLeftRadius) || 26 };
      prepareCover(trigger);
      root.hidden = false;
      hint.classList.remove('is-gone');
      reveal.set({ p: 0 });
      renderScenesBar();
      try {
        await show(sceneId || scenes[0].id);
      } catch {
        root.hidden = true;
        island.notice({ icon: 'globe', text: '環景暫時打不開，稍後再試試' });
        return;
      }
      isOpen = true;
      setStatusSurface('dark');
      reveal.to({ p: 1 }, Motion.spring('sheet'));
      pushBack(() => {
        backPushed = false;
        settleClosed();
      });
      backPushed = true;
      root.focus?.({ preventScroll: true });
    },
    close: requestClose,
  };
}
