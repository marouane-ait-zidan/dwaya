import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { doseState, focusDose, nextDose } from '../src/core/doses';
import { at, draft, driver, openRepo } from './helpers';

const today = '2026-12-10';

test('a new medicine creates only doses that are still ahead today', async () => {
  const r = await openRepo();
  await r.addMed(draft({ times: ['08:00', '20:00'] }), at('2026-12-10 10:00'));
  assert.deepEqual((await r.doses(today, today)).map((d) => d.time), ['20:00']);
});

test('syncing many times never duplicates a dose, and fills days the app was closed', async () => {
  const r = await openRepo();
  await r.addMed(draft({ times: ['08:00', '20:00'] }), at('2026-12-10 07:00'));
  for (let i = 0; i < 5; i++) await r.sync(at('2026-12-10 09:00'));
  assert.equal((await r.doses(today, today)).length, 2);
  await r.sync(at('2026-12-13 09:00'));
  const all = await r.doses('2026-12-10', '2026-12-13');
  assert.equal(all.length, 8);
  assert.ok(all.every((d) => d.status === 'pending'), 'nothing is ever marked as taken automatically');
});

test('confirming saves the exact moment, and a second tap changes nothing', async () => {
  const r = await openRepo();
  await r.addMed(draft(), at('2026-12-10 07:00'));
  const [d] = await r.doses(today, today);
  const t1 = at('2026-12-10 08:03');
  const results = await Promise.all([r.take(d.id, t1), r.take(d.id, t1 + 200), r.take(d.id, t1 + 400)]);
  assert.deepEqual(results.map((x) => x.result), ['saved', 'already', 'already']);
  assert.equal((await r.dose(d.id))!.confirmedAt, t1);
});

test('a mistake can be corrected both ways', async () => {
  const r = await openRepo();
  await r.addMed(draft(), at('2026-12-10 07:00'));
  const [d] = await r.doses(today, today);
  await r.take(d.id, at('2026-12-10 08:00'));
  await r.undo(d.id);
  assert.equal((await r.dose(d.id))!.status, 'pending');
  await r.skip(d.id, at('2026-12-10 08:05'));
  assert.equal((await r.dose(d.id))!.status, 'skipped');
  await r.undo(d.id);
  assert.equal((await r.take(d.id, at('2026-12-10 08:10'))).result, 'saved');
});

test('"Later" keeps the dose pending', async () => {
  const r = await openRepo();
  await r.addMed(draft(), at('2026-12-10 07:00'));
  const [d] = await r.doses(today, today);
  await r.snooze([d.id], at('2026-12-10 08:10'));
  const s = (await r.dose(d.id))!;
  assert.equal(s.status, 'pending');
  assert.equal(doseState(s, at('2026-12-10 08:05'), 60), 'snoozed');
  assert.equal(doseState(s, at('2026-12-10 08:10'), 60), 'due');
  assert.equal(doseState(s, at('2026-12-10 09:15'), 60), 'unconfirmed');
});

test('moving a dose that is already taken does not ask for it again the same day', async () => {
  const r = await openRepo();
  const id = await r.addMed(draft({ times: ['20:00'] }), at('2026-12-10 07:00'));
  const [d] = await r.doses(today, today);
  await r.take(d.id, at('2026-12-10 20:01'));
  const res = await r.updateMed(id, draft({ times: ['21:00'] }), at('2026-12-10 20:10'));
  assert.equal(res.startsTomorrow, true);
  assert.deepEqual((await r.doses(today, today)).map((x) => [x.time, x.status]), [['20:00', 'taken']]);
  await r.sync(at('2026-12-11 07:00'));
  assert.deepEqual((await r.doses('2026-12-11', '2026-12-11')).map((x) => x.time), ['21:00']);
});

test('moving an unanswered dose replaces it instead of showing two', async () => {
  const r = await openRepo();
  const id = await r.addMed(draft({ times: ['20:00'] }), at('2026-12-10 07:00'));
  await r.updateMed(id, draft({ times: ['21:00'] }), at('2026-12-10 20:10'));
  assert.deepEqual((await r.doses(today, today)).map((x) => x.time), ['21:00']);
});

test('an edit does not rewrite history', async () => {
  const r = await openRepo();
  const id = await r.addMed(draft({ qty: 1 }), at('2026-12-08 07:00'));
  await r.updateMed(id, draft({ qty: 2, times: ['09:00'] }), at('2026-12-10 07:00'));
  const past = await r.doses('2026-12-08', '2026-12-09');
  assert.deepEqual(past.map((d) => [d.time, d.qty]), [['08:00', 1], ['08:00', 1]]);
  assert.deepEqual((await r.doses(today, today)).map((d) => [d.time, d.qty]), [['09:00', 2]]);
});

test('making today a dose day does not invent a dose from this morning', async () => {
  const r = await openRepo();
  const id = await r.addMed(draft({ days: 1, times: ['08:00', '20:00'] }), at('2026-12-01 07:00')); // Sundays only
  await r.updateMed(id, draft({ days: 127, times: ['08:00', '20:00'] }), at('2026-12-10 14:00'));
  assert.deepEqual((await r.doses(today, today)).map((d) => d.time), ['20:00']);
});

test('days of the week, start and end dates are respected', async () => {
  const r = await openRepo();
  // Monday + Thursday, from the 10th (Thursday) to the 17th (Thursday)
  await r.addMed(draft({ days: (1 << 1) | (1 << 4), startDate: '2026-12-10', endDate: '2026-12-17' }), at('2026-12-05 07:00'));
  await r.sync(at('2026-12-31 07:00'));
  assert.deepEqual((await r.doses('2026-12-01', '2026-12-31')).map((d) => d.date), ['2026-12-10', '2026-12-14', '2026-12-17']);
});

test('stopping a medicine keeps its history and removes what is ahead', async () => {
  const r = await openRepo();
  const id = await r.addMed(draft({ times: ['08:00', '20:00'] }), at('2026-12-10 07:00'));
  const [d] = await r.doses(today, today);
  await r.take(d.id, at('2026-12-10 08:00'));
  await r.stopMed(id, at('2026-12-10 12:00'));
  await r.sync(at('2026-12-12 12:00'));
  assert.deepEqual((await r.doses('2026-12-01', '2026-12-31')).map((x) => [x.time, x.status]), [['08:00', 'taken']]);
  assert.equal((await r.meds()).length, 0);
  assert.equal((await r.med(id))!.name, 'Metformine');
});

test('demo data never mixes with real medicines', async () => {
  const r = await openRepo();
  const now = at('2026-12-10 12:00');
  assert.equal(await r.loadDemo([{ med: draft({ startDate: '2026-11-26' }), missed: [2] }], 14, now), true);
  const demo = await r.doses('2026-11-01', today);
  assert.equal(demo.length, 15);
  assert.ok(demo.every((d) => d.isDemo));
  assert.equal(demo.filter((d) => d.status === 'pending').length, 1);
  await r.addMed(draft({ name: 'Real', times: ['20:00'] }), now);
  assert.deepEqual((await r.doses('2026-11-01', today)).map((d) => [d.medName, d.isDemo]), [['Real', false]]);
  assert.equal(await r.loadDemo([{ med: draft(), missed: [] }], 14, now), false);
});

test('everything survives closing and reopening the app', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'dwaya-')), 'a.db');
  const now = at('2026-12-10 07:00');
  const d1 = driver(file);
  const r1 = await openRepo(d1);
  await r1.addMed(draft({ times: ['08:00', '20:00'] }), now);
  await r1.saveSettings({ lang: 'fr', name: 'Fatima', onboarded: true });
  await r1.saveContact({ kind: 'doctor', name: 'Dr', phone: '0522' });
  await r1.take((await r1.doses(today, today))[0].id, at('2026-12-10 08:01'));
  d1.close();
  const r2 = await openRepo(driver(file));
  await r2.sync(at('2026-12-10 08:30'));
  assert.deepEqual((await r2.doses(today, today)).map((d) => d.status), ['taken', 'pending']);
  assert.equal((await r2.settings()).name, 'Fatima');
  assert.equal((await r2.contacts())[0].phone, '0522');
});

test('the home screen picks the right dose', async () => {
  const r = await openRepo();
  const start = at('2026-12-10 06:00');
  await r.addMed(draft({ name: 'A', times: ['08:00', '20:00'] }), start);
  await r.addMed(draft({ name: 'B', times: ['08:00'] }), start);
  const look = async (t: string) => {
    const f = focusDose(await r.doses('2026-12-09', '2026-12-11'), at(t), 60);
    return f && [f.dose.medName, f.dose.time, f.state, f.waiting];
  };
  assert.deepEqual(await look('2026-12-10 06:30'), ['A', '08:00', 'upcoming', 1]);
  assert.deepEqual(await look('2026-12-10 08:00'), ['A', '08:00', 'due', 2]);
  await r.take('id' + '', 0); // unknown id is harmless
  const [a, b] = await r.doses(today, today);
  await r.take(a.id, at('2026-12-10 08:01'));
  assert.deepEqual(await look('2026-12-10 08:02'), ['B', '08:00', 'due', 1]);
  assert.deepEqual(await look('2026-12-10 12:00'), ['B', '08:00', 'unconfirmed', 1]);
  await r.take(b.id, at('2026-12-10 12:00'));
  assert.deepEqual(await look('2026-12-10 12:01'), ['A', '20:00', 'upcoming', 1]);
  // After midnight last night's dose is still there, by morning it is not.
  assert.deepEqual(await look('2026-12-11 00:20'), ['A', '20:00', 'unconfirmed', 1]);
  assert.equal(await look('2026-12-11 05:00'), null);
  const next = nextDose(await r.meds(), await r.doses(today, today), at('2026-12-10 21:00'));
  assert.deepEqual([next!.medName, next!.date, next!.time], ['A', '2026-12-11', '08:00']);
});
