import type { Dict } from '../i18n';
import { addDays, clock, dateKey, MIN } from './time';
import type { MedDraft } from './types';

/** Five sample medicines and two weeks of answers. Always marked as demo in the database and on screen. */
export function demoMeds(t: Dict, now: number): { med: MedDraft; missed: number[] }[] {
  const startDate = addDays(dateKey(now), -14);
  // One medicine is due at this moment, so the main button can be tried straight away.
  const current = clock(Math.floor(now / (5 * MIN)) * 5 * MIN);
  const base = { photo: null, days: 127, startDate, endDate: null };
  const n = t.demoNames;
  return [
    { med: { ...base, name: 'Amlodipine', strength: '5 mg', form: 'tablet', color: 'white', qty: 1, food: 'any', note: n.pressure, times: [current] }, missed: [5] },
    { med: { ...base, name: 'Metformine', strength: '850 mg', form: 'oval', color: 'yellow', qty: 1, food: 'after', note: n.sugar, times: ['08:00', '20:00'] }, missed: [3] },
    { med: { ...base, name: 'Aspirine', strength: '100 mg', form: 'tablet', color: 'pink', qty: 1, food: 'after', note: n.heart, times: ['13:00'] }, missed: [] },
    { med: { ...base, name: 'Atorvastatine', strength: '20 mg', form: 'oval', color: 'blue', qty: 1, food: 'any', note: n.fat, times: ['21:00'] }, missed: [9] },
    { med: { ...base, name: 'Oméprazole', strength: '20 mg', form: 'capsule', color: 'red', qty: 1, food: 'before', note: n.stomach, times: ['07:30'] }, missed: [] },
  ];
}
