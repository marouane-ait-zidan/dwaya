import { baseTime, dosesOn } from './doses';
import { addDays, clock, dateKey, instant, MIN } from './time';
import type { AlertMode, Dose, Med } from './types';

export type ReminderKind = 'dose' | 'again' | 'unconfirmed' | 'keepalive';

export interface PlannedReminder {
  /** Stable id: planning twice replaces a reminder, it never adds a second one. */
  id: string;
  at: number;
  kind: ReminderKind;
  doseIds: string[];
  title: string;
  body: string;
  /** Which buttons the notification carries. */
  category: 'one' | 'many' | 'none';
  channel: AlertMode;
}

export interface PlanTexts {
  title(kind: Exclude<ReminderKind, 'keepalive'>, doses: Dose[], time: string, hideNames: boolean): string;
  body(kind: Exclude<ReminderKind, 'keepalive'>, doses: Dose[], time: string, hideNames: boolean): string;
  keepaliveTitle: string;
  keepaliveBody: string;
}

export interface PlanOptions {
  alertMode: AlertMode;
  alertDelay: number;
  familyAlerts: boolean;
  hideNames: boolean;
  /** iOS keeps only 64 pending notifications, Android 500 alarms. */
  limit: number;
}

export const HORIZON_DAYS = 14;
const AGAIN_MIN = [10, 30];
const FULL_DETAIL_DAYS = 3;

/**
 * Works out every notification the phone should hold right now.
 * Pure: same input, same output. The caller compares the result with what is already scheduled.
 */
export function planReminders(
  meds: Med[],
  stored: Dose[],
  now: number,
  texts: PlanTexts,
  o: PlanOptions,
): PlannedReminder[] {
  const today = dateKey(now);
  const storedIds = new Set(stored.map((d) => d.id));
  const pending = stored.filter((d) => d.status === 'pending');
  for (let i = 0; i < HORIZON_DAYS; i++) {
    for (const med of meds) {
      for (const d of dosesOn(med, addDays(today, i))) if (!storedIds.has(d.id)) pending.push(d);
    }
  }

  // Medicines due at the same moment share one notification: five pills must not ring five times.
  const slots = new Map<number, Dose[]>();
  for (const d of pending) {
    const at = baseTime(d);
    slots.set(at, [...(slots.get(at) ?? []), d]);
  }

  const main: PlannedReminder[] = [];
  const extra: PlannedReminder[] = [];
  const detailUntil = now + FULL_DETAIL_DAYS * 24 * 60 * MIN;

  for (const [base, unsorted] of slots) {
    const doses = unsorted.sort((a, b) => a.medName.localeCompare(b.medName) || a.id.localeCompare(b.id));
    const planned = clock(instant(doses[0].date, doses[0].time));
    const make = (kind: Exclude<ReminderKind, 'keepalive'>, at: number, n: number): PlannedReminder => ({
      id: `r-${base}-${kind}${n}`,
      at,
      kind,
      doseIds: doses.map((d) => d.id),
      title: texts.title(kind, doses, planned, o.hideNames),
      body: texts.body(kind, doses, planned, o.hideNames),
      category: doses.length === 1 ? 'one' : 'many',
      channel: o.alertMode,
    });
    if (base > now) main.push(make('dose', base, 0));
    if (base < detailUntil) {
      AGAIN_MIN.filter((m) => m < o.alertDelay).forEach((m, i) => {
        if (base + m * MIN > now) extra.push(make('again', base + m * MIN, i + 1));
      });
      const alertAt = base + o.alertDelay * MIN;
      if (o.familyAlerts && alertAt > now) extra.push(make('unconfirmed', alertAt, 0));
    }
  }

  const time = (a: PlannedReminder, b: PlannedReminder) => a.at - b.at || a.id.localeCompare(b.id);
  main.sort(time);
  extra.sort(time);

  // When the system limit is tight, the next two days come first in full, then plain reminders.
  const soon = now + 2 * 24 * 60 * MIN;
  const ordered = [
    ...[...main, ...extra].filter((r) => r.at < soon).sort(time),
    ...main.filter((r) => r.at >= soon),
    ...extra.filter((r) => r.at >= soon),
  ];
  const kept = ordered.slice(0, o.limit - 1);

  // If the app is not opened for a long time the planned reminders run out. Say so before silence.
  if (kept.length) {
    const cutShort = kept.length < ordered.length;
    const after = addDays(today, HORIZON_DAYS);
    const goesOn = meds.some((m) => m.archivedAt === null && (!m.endDate || m.endDate >= after));
    if (cutShort || goesOn) {
      kept.push({
        id: 'r-keepalive',
        at: Math.max(...kept.map((r) => r.at)) + 5 * MIN,
        kind: 'keepalive',
        doseIds: [],
        title: texts.keepaliveTitle,
        body: texts.keepaliveBody,
        category: 'none',
        channel: o.alertMode,
      });
    }
  }
  return kept.sort(time);
}

/** Changes whenever anything the person would notice changes. */
export const fingerprint = (r: PlannedReminder) =>
  [r.at, r.title, r.body, r.category, r.channel, r.doseIds.join(',')].join('~');

export function reconcile(
  wanted: PlannedReminder[],
  existing: { id: string; fp: string | null }[],
): { cancel: string[]; schedule: PlannedReminder[] } {
  const have = new Map(existing.map((e) => [e.id, e.fp]));
  const want = new Set(wanted.map((w) => w.id));
  return {
    cancel: existing.filter((e) => !want.has(e.id)).map((e) => e.id),
    schedule: wanted.filter((w) => have.get(w.id) !== fingerprint(w)),
  };
}
