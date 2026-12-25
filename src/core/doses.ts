import { addDays, dateKey, instant, MIN, weekday } from './time';
import type { DateKey, Dose, DoseState, Med, TimeKey } from './types';

/** A dose can be answered from the big button this long before its time. */
export const EARLY_MIN = 15;
/** After midnight, last night's unanswered dose stays on the home screen this long. */
const CARRY_OVER_MIN = 6 * 60;

export const doseId = (medId: string, date: DateKey, time: TimeKey) => `${medId}|${date}|${time}`;

export function isScheduledOn(med: Med, date: DateKey): boolean {
  if (date < med.startDate) return false;
  if (med.endDate && date > med.endDate) return false;
  return (med.days & (1 << weekday(date))) !== 0;
}

/** The doses a medicine should have on one day, according to its current schedule. */
export function dosesOn(med: Med, date: DateKey): Dose[] {
  if (med.archivedAt !== null || !isScheduledOn(med, date)) return [];
  return med.times
    .filter((t) => instant(date, t.time) >= t.since)
    .map((t) => ({
      id: doseId(med.id, date, t.time),
      medId: med.id,
      date,
      time: t.time,
      status: 'pending' as const,
      confirmedAt: null,
      snoozedUntil: null,
      medName: med.name,
      strength: med.strength,
      form: med.form,
      qty: med.qty,
      isDemo: med.isDemo,
    }));
}

/** The moment reminders count from: the planned time, or the end of the last "Later". */
export function baseTime(d: Pick<Dose, 'date' | 'time' | 'snoozedUntil'>): number {
  return Math.max(instant(d.date, d.time), d.snoozedUntil ?? 0);
}

export function doseState(d: Dose, now: number, alertDelay: number): DoseState {
  if (d.status !== 'pending') return d.status;
  if (d.snoozedUntil !== null && d.snoozedUntil > now) return 'snoozed';
  if (now < instant(d.date, d.time) - EARLY_MIN * MIN) return 'upcoming';
  if (now < baseTime(d) + alertDelay * MIN) return 'due';
  return 'unconfirmed';
}

const byTime = (a: Dose, b: Dose) =>
  instant(a.date, a.time) - instant(b.date, b.time) || a.medName.localeCompare(b.medName) || a.id.localeCompare(b.id);

/** False when the answer came much later (or earlier) than planned: then we only know when it was confirmed. */
export function answeredOnTime(d: Dose, alertDelay: number): boolean {
  const planned = instant(d.date, d.time);
  return d.confirmedAt !== null && d.confirmedAt >= planned - EARLY_MIN * MIN && d.confirmedAt < planned + alertDelay * MIN;
}

export interface Focus {
  dose: Dose;
  state: DoseState;
  /** How many doses are waiting for an answer right now, this one included. */
  waiting: number;
}

/** The single dose the home screen talks about. */
export function focusDose(doses: Dose[], now: number, alertDelay: number): Focus | null {
  const today = dateKey(now);
  const open = doses
    .filter((d) => d.status === 'pending')
    .filter((d) => d.date === today || now - baseTime(d) < CARRY_OVER_MIN * MIN)
    .sort(byTime)
    .map((dose) => ({ dose, state: doseState(dose, now, alertDelay) }));
  for (const state of ['due', 'snoozed', 'unconfirmed', 'upcoming'] as const) {
    const group = open.filter((o) => o.state === state);
    if (group.length) return { ...group[0], waiting: state === 'due' ? group.length : 1 };
  }
  return null;
}

export function sortDoses(doses: Dose[]): Dose[] {
  return [...doses].sort(byTime);
}

/** The next planned dose after `now`, looking up to two weeks ahead. */
export function nextDose(meds: Med[], doses: Dose[], now: number, exceptId?: string): Dose | null {
  const today = dateKey(now);
  const known = doses.filter((d) => d.date === today && d.status === 'pending');
  for (let i = 0; i <= 14; i++) {
    const day = addDays(today, i);
    const list = (i === 0 ? known : meds.flatMap((m) => dosesOn(m, day)))
      .filter((d) => instant(d.date, d.time) > now && d.id !== exceptId)
      .sort(byTime);
    if (list.length) return list[0];
  }
  return null;
}

export type DaySummary = 'none' | 'done' | 'open' | 'attention';

export function daySummary(doses: Dose[], now: number, alertDelay: number): DaySummary {
  if (!doses.length) return 'none';
  const states = doses.map((d) => doseState(d, now, alertDelay));
  if (states.some((s) => s === 'unconfirmed' || s === 'skipped')) return 'attention';
  if (states.every((s) => s === 'taken')) return 'done';
  return 'open';
}
