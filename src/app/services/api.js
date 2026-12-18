const MIN_DELAY = 650;
const MAX_DELAY = 1050;

function wait() {
  const ms = MIN_DELAY + Math.random() * (MAX_DELAY - MIN_DELAY);
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function bookingCode(date, random = Math.random) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const tail = String(Math.floor(random() * 9000) + 1000);
  return `YL-${month}${day}-${tail}`;
}

export async function request(name, payload, handlers) {
  await wait();
  const handler = handlers[name];
  if (!handler) throw new Error(`unknown request ${name}`);
  return handler(payload);
}
