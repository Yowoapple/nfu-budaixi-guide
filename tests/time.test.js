import { describe, expect, it } from 'vitest';
import { countdownLabel, openStatus, relativeDay, sessions, showStatus } from '../src/app/core/time.js';

const hours = { open: '10:00', close: '18:00', closedWeekdays: [1, 2] };
const show = { weekdays: [6, 0], time: '14:30', minutes: 30 };

function at(text) {
  return new Date(text);
}

describe('openStatus', () => {
  it('is open on a Friday afternoon', () => {
    expect(openStatus(hours, at('2026-12-18T15:00:00'))).toMatchObject({ state: 'open', title: '開館中' });
  });

  it('reports before opening', () => {
    expect(openStatus(hours, at('2026-12-18T08:00:00'))).toMatchObject({ state: 'before', detail: '今天 10:00 開館' });
  });

  it('points to tomorrow after closing', () => {
    expect(openStatus(hours, at('2026-12-18T19:00:00'))).toMatchObject({ state: 'after', detail: '明天 10:00 開館' });
  });

  it('skips closed Monday and Tuesday', () => {
    expect(openStatus(hours, at('2026-12-21T12:00:00'))).toMatchObject({ state: 'closed', detail: '週三 10:00 開館' });
  });
});

describe('sessions and showStatus', () => {
  it('lists the next weekend sessions from a Friday', () => {
    const list = sessions(show, at('2026-12-18T15:00:00'));
    expect(list.map((d) => d.getDate())).toEqual([19, 20]);
  });

  it('skips a session that already started', () => {
    const list = sessions(show, at('2026-12-19T14:31:00'));
    expect(list.map((d) => d.getDate())).toEqual([20, 26]);
  });

  it('is live during the show', () => {
    expect(showStatus(show, at('2026-12-19T14:40:00')).state).toBe('live');
  });

  it('is upcoming after the show ends', () => {
    const status = showStatus(show, at('2026-12-19T15:10:00'));
    expect(status.state).toBe('upcoming');
    expect(status.start.getDate()).toBe(20);
  });
});

describe('labels', () => {
  it('formats countdowns', () => {
    expect(countdownLabel((24 + 21) * 3600000 + 5 * 60000)).toBe('還有 1 天 21 小時');
    expect(countdownLabel(3 * 3600000 + 12 * 60000)).toBe('還有 3 小時 12 分');
    expect(countdownLabel(25 * 60000)).toBe('還有 25 分鐘');
    expect(countdownLabel(0)).toBe('即將開演');
  });

  it('names relative days', () => {
    const now = at('2026-12-18T12:00:00');
    expect(relativeDay(at('2026-12-18T20:00:00'), now)).toBe('今天');
    expect(relativeDay(at('2026-12-19T09:00:00'), now)).toBe('明天');
    expect(relativeDay(at('2026-12-20T09:00:00'), now)).toBe('週日');
  });
});
