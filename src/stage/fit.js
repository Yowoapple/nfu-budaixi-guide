const MARGIN = 48;

export function fitDevice(device) {
  const body = device.firstElementChild;

  function measure() {
    const width = body.offsetWidth;
    const height = body.offsetHeight;
    if (!width || !height) return;
    const scale = Math.min(1, (window.innerWidth - MARGIN * 2) / width, (window.innerHeight - MARGIN * 2) / height);
    device.style.setProperty('--device-scale', String(Math.max(0.4, scale)));
  }

  measure();
  window.addEventListener('resize', measure);
  return () => window.removeEventListener('resize', measure);
}
