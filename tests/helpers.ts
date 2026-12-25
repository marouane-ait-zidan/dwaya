import { DatabaseSync } from 'node:sqlite';
import { Repo, type Driver, type Param } from '../src/db/repo';
import type { MedDraft } from '../src/core/types';

export function driver(file = ':memory:'): Driver & { close(): void } {
  const db = new DatabaseSync(file);
  return {
    exec: async (sql) => db.exec(sql),
    run: async (sql, params: Param[] = []) => ({ changes: Number(db.prepare(sql).run(...params).changes) }),
    all: async <T,>(sql: string, params: Param[] = []) => db.prepare(sql).all(...params) as T[],
    close: () => db.close(),
  };
}

let n = 0;
export const newId = () => `id${++n}`;
export const openRepo = (d = driver()) => Repo.open(d, newId);

export const at = (s: string) => {
  const [date, time] = s.split(' ');
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, mi).getTime();
};

export const draft = (over: Partial<MedDraft> = {}): MedDraft => ({
  name: 'Metformine', strength: '850 mg', form: 'tablet', color: 'white', photo: null, qty: 1, food: 'after', note: '',
  days: 127, startDate: '2026-12-01', endDate: null, times: ['08:00'], ...over,
});
