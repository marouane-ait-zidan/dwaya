import type { PlanTexts } from '../core/plan';
import { addDays, dateKey, weekday } from '../core/time';
import type { DateKey, Dose, Lang } from '../core/types';
import { ar } from './ar';
import { ary } from './ary';
import { fr, type Dict } from './fr';

export type { Dict };
export const dictionaries: Record<Lang, Dict> = { ary, ar, fr };
export const isRtl = (lang: Lang) => lang !== 'fr';

/** "vendredi 25 décembre" */
export function longDate(t: Dict, date: DateKey): string {
  const [, m, d] = date.split('-').map(Number);
  return `${t.days[weekday(date)]} ${d} ${t.months[m - 1]}`;
}

export function shortDate(t: Dict, date: DateKey): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d} ${t.months[m - 1]}`;
}

export function relativeDate(t: Dict, date: DateKey, now: number): string {
  const today = dateKey(now);
  if (date === today) return t.today;
  if (date === addDays(today, 1)) return t.tomorrow;
  if (date === addDays(today, -1)) return t.yesterday;
  return longDate(t, date);
}

/** Keeps "5 mg" from turning into "mg 5" when it sits inside Arabic text. */
export const isolate = (s: string) => (s ? `\u2068${s}\u2069` : '');
export const plain = (s: string) => s.replace(/[\u2066-\u2069]/g, '').replace(/\u00a0/g, ' ');

export const label = (name: string, strength: string) => isolate([name, strength.replace(/ /g, '\u00a0')].filter(Boolean).join(' '));
export const medLabel = (d: Pick<Dose, 'medName' | 'strength'>) => label(d.medName, d.strength);

/** Joins facts that are each short sentences on their own. Keeps Latin names readable inside Arabic. */
export const joinFacts = (parts: (string | null | undefined | false)[], rtl: boolean) =>
  parts.filter(Boolean).join(rtl ? '، ' : ', ');

export function planTexts(t: Dict, rtl: boolean): PlanTexts {
  const names = (doses: Dose[]) => doses.map(medLabel).join(rtl ? '، ' : ', ');
  const mark = (doses: Dose[]) => (doses.some((d) => d.isDemo) ? `[${t.demo}] ` : '');
  return {
    title(kind, doses, time) {
      const text =
        kind === 'again' ? t.nAgain(time)
        : kind === 'unconfirmed' ? t.nUnconfirmed(time)
        : doses.length === 1 ? t.nDoseOne(time)
        : t.nDoseMany(time, doses.length);
      return mark(doses) + text;
    },
    body(kind, doses, _time, hideNames) {
      if (hideNames) return t.nHidden;
      if (kind === 'unconfirmed') return t.nUnconfirmedBody(names(doses));
      if (doses.length === 1) return joinFacts([medLabel(doses[0]), t.qty(doses[0].form, doses[0].qty)], rtl);
      return names(doses);
    },
    keepaliveTitle: t.nKeepTitle,
    keepaliveBody: t.nKeepBody,
  };
}
