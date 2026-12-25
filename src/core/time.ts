import type { DateKey, TimeKey } from './types';

export const MIN = 60_000;
export const pad = (n: number) => String(n).padStart(2, '0');

export function dateKey(ms: number): DateKey {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function clock(ms: number): TimeKey {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function parts(date: DateKey): [number, number, number] {
  const [y, m, d] = date.split('-').map(Number);
  return [y, m - 1, d];
}

/**
 * Wall-clock date + time -> instant, using the phone's current time zone.
 * "08:00" therefore stays 08:00 through clock changes and travel.
 */
export function instant(date: DateKey, time: TimeKey): number {
  const [y, m, d] = parts(date);
  const [h, mi] = time.split(':').map(Number);
  return new Date(y, m, d, h, mi, 0, 0).getTime();
}

/** Calendar arithmetic at noon, so a 23- or 25-hour day can never skip or repeat a date. */
export function addDays(date: DateKey, n: number): DateKey {
  const [y, m, d] = parts(date);
  return dateKey(new Date(y, m, d + n, 12).getTime());
}

export function weekday(date: DateKey): number {
  const [y, m, d] = parts(date);
  return new Date(y, m, d, 12).getDay();
}

/** Monday of the week that contains the date. */
export function weekStart(date: DateKey): DateKey {
  return addDays(date, -((weekday(date) + 6) % 7));
}

export function shiftTime(time: TimeKey, minutes: number): TimeKey {
  const [h, m] = time.split(':').map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export type DayPart = 'morning' | 'noon' | 'evening' | 'night';
export function dayPart(ms: number): DayPart {
  const h = new Date(ms).getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'noon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}
