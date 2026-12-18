import { imageFor } from '../../services/images.js';

const BASE = import.meta.env.BASE_URL;

export function createHeroVideo(video) {
  const poster = imageFor('building-facade-dusk');
  video.poster = poster ? poster.src : `${BASE}media/promo-poster.webp`;
  video.src = `${BASE}media/promo-loop.mp4`;
  let wanted = false;
  let held = false;

  function sync() {
    if (wanted && !held && document.visibilityState === 'visible') {
      const attempt = video.play();
      if (attempt) attempt.catch(() => {});
    } else {
      video.pause();
    }
  }

  document.addEventListener('visibilitychange', sync);

  return {
    element: video,
    hold(on) {
      held = on;
      sync();
    },
    setPlaying(on) {
      if (on === wanted) return;
      wanted = on;
      sync();
    },
  };
}
