const WEEKDAYS = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function parseClock(text) {
  const [h, m] = text.split(':').map(Number);
  return { h, m };
}

export function atClock(day, text) {
  const { h, m } = parseClock(text);
  const date = new Date(day);
  date.setHours(h, m, 0, 0);
  return date;
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function weekdayLabel(date) {
  return WEEKDAYS[date.getDay()];
}

export function dateLabel(date) {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export function relativeDay(date, now) {
  const a = new Date(now);
  a.setHours(0, 0, 0, 0);
  const b = new Date(date);
  b.setHours(0, 0, 0, 0);
  const diff = Math.round((b - a) / DAY);
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  return weekdayLabel(date);
}

export function sessions(show, now, count = 2) {
  const list = [];
  for (let offset = 0; offset < 21 && list.length < count; offset += 1) {
    const day = addDays(now, offset);
    if (!show.weekdays.includes(day.getDay())) continue;
    const start = atClock(day, show.time);
    if (start.getTime() <= now.getTime()) continue;
    list.push(start);
  }
  return list;
}

export function showStatus(show, now) {
  const todayStart = atClock(now, show.time);
  const todayEnd = new Date(todayStart.getTime() + show.minutes * MINUTE);
  if (show.weekdays.includes(now.getDay()) && now >= todayStart && now < todayEnd) {
    return { state: 'live', start: todayStart, end: todayEnd };
  }
  const [next] = sessions(show, now, 1);
  return { state: 'upcoming', start: next, end: new Date(next.getTime() + show.minutes * MINUTE) };
}

export function countdownLabel(ms) {
  if (ms <= 0) return '即將開演';
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  const minutes = Math.max(1, Math.ceil((ms % HOUR) / MINUTE));
  if (days > 0) return `還有 ${days} 天 ${hours} 小時`;
  if (hours > 0) return `還有 ${hours} 小時 ${minutes === 60 ? 59 : minutes} 分`;
  return `還有 ${minutes} 分鐘`;
}

function nextOpenDay(hours, now) {
  for (let offset = 1; offset <= 7; offset += 1) {
    const day = addDays(now, offset);
    if (!hours.closedWeekdays.includes(day.getDay())) return day;
  }
  return addDays(now, 1);
}

export function openStatus(hours, now) {
  const closedToday = hours.closedWeekdays.includes(now.getDay());
  const open = atClock(now, hours.open);
  const close = atClock(now, hours.close);
  if (!closedToday && now >= open && now < close) {
    return { state: 'open', title: '開館中', detail: `今天 ${hours.open} 到 ${hours.close}` };
  }
  if (!closedToday && now < open) {
    return { state: 'before', title: '尚未開館', detail: `今天 ${hours.open} 開館` };
  }
  const day = nextOpenDay(hours, now);
  const when = relativeDay(day, now);
  return {
    state: closedToday ? 'closed' : 'after',
    title: closedToday ? '今天休館' : '今天已閉館',
    detail: `${when} ${hours.open} 開館`,
  };
}
