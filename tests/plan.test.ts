import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fingerprint, planReminders, reconcile, type PlanOptions, type PlanTexts } from '../src/core/plan';
import { addDays, clock, dateKey, instant, shiftTime, weekStart } from '../src/core/time';
import { at, draft, openRepo } from './helpers';

const texts: PlanTexts = {
  title: (k, d, t) => `${k} ${t} ${d.length}`,
  body: (_k, d, _t, hide) => (hide ? '***' : d.map((x) => x.medName).join('+')),
  keepaliveTitle: 'open', keepaliveBody: 'open',
};
const o: PlanOptions = { alertMode: 'both', alertDelay: 60, familyAlerts: true, hideNames: false, limit: 400 };
const day = '2026-12-10';

async function setup(times = ['08:00']) {
  const r = await openRepo();
  await r.addMed(draft({ name: 'A', times }), at(`${day} 06:00`));
  const plan = async (t: string, opt: Partial<PlanOptions> = {}) =>
    planReminders(await r.meds(), await r.doses(addDays(day, -1), addDays(day, 5)), at(t), texts, { ...o, ...opt });
  return { r, plan };
}
const on = (list: { at: number }[], d: string) => list.filter((x) => dateKey(x.at) === d);

test('one dose rings on time, twice more, then warns it is not confirmed', async () => {
  const { plan } = await setup();
  assert.deepEqual(on(await plan(`${day} 06:00`), day).map((x: any) => `${clock(x.at)} ${x.kind}`),
    ['08:00 dose', '08:10 again', '08:30 again', '09:00 unconfirmed']);
});

test('several medicines at the same time share one notification', async () => {
  const { r, plan } = await setup();
  await r.addMed(draft({ name: 'B' }), at(`${day} 06:00`));
  const first = (await plan(`${day} 06:00`))[0];
  assert.equal(first.doseIds.length, 2);
  assert.equal(first.category, 'many');
  assert.equal(first.body, 'A+B');
  const [a] = await r.doses(day, day);
  await r.take(a.id, at(`${day} 08:01`));
  const left = on(await plan(`${day} 08:02`), day) as any[];
  assert.ok(left.every((x) => x.body === 'B' && x.category === 'one'), 'only what is still open is repeated');
});

test('nothing rings after the dose is confirmed', async () => {
  const { r, plan } = await setup();
  await r.take((await r.doses(day, day))[0].id, at(`${day} 07:45`));
  assert.equal(on(await plan(`${day} 07:46`), day).length, 0);
  assert.ok(on(await plan(`${day} 07:46`), '2026-12-11').length > 0);
});

test('"Later" moves the reminders', async () => {
  const { r, plan } = await setup();
  await r.snooze([(await r.doses(day, day))[0].id], at(`${day} 08:15`));
  assert.deepEqual(on(await plan(`${day} 08:05`), day).map((x: any) => `${clock(x.at)} ${x.kind}`),
    ['08:15 dose', '08:25 again', '08:45 again', '09:15 unconfirmed']);
});

test('planning twice produces no duplicates and no needless work', async () => {
  const { plan } = await setup(['08:00', '20:00']);
  const p1 = await plan(`${day} 06:00`);
  assert.equal(new Set(p1.map((x) => x.id)).size, p1.length);
  const existing = p1.map((x) => ({ id: x.id, fp: fingerprint(x) }));
  assert.deepEqual(reconcile(await plan(`${day} 06:00`), existing), { cancel: [], schedule: [] });
  const later = await plan(`${day} 09:30`);
  const { cancel, schedule } = reconcile(later, existing);
  assert.equal(cancel.length, 4, 'only the reminders that already rang are dropped');
  assert.ok(schedule.every((s) => !existing.some((e) => e.id === s.id && e.fp === fingerprint(s))));
});

test('system limits are respected, nearest reminders win, and the app warns before going silent', async () => {
  const { r, plan } = await setup(['07:00', '10:00', '13:00', '16:00', '19:00', '22:00']);
  await r.addMed(draft({ name: 'B', times: ['08:00', '11:00', '14:00', '17:00'] }), at(`${day} 06:00`));
  const p = await plan(`${day} 06:00`, { limit: 60 });
  assert.ok(p.length <= 60);
  assert.equal(p.at(-1)!.kind, 'keepalive');
  assert.equal(on(p, day).filter((x: any) => x.kind === 'dose').length, 10);
  assert.equal(on(p, day).filter((x: any) => x.kind === 'unconfirmed').length > 0, true);
});

test('a treatment that ends does not leave a "please open the app" reminder behind', async () => {
  const r = await openRepo();
  await r.addMed(draft({ endDate: '2026-12-12' }), at(`${day} 06:00`));
  const p = planReminders(await r.meds(), await r.doses(day, day), at(`${day} 06:00`), texts, o);
  assert.equal(p.filter((x) => x.kind === 'dose').length, 3);
  assert.equal(p.some((x) => x.kind === 'keepalive'), false);
});

test('08:00 stays 08:00 when the clocks change', () => {
  // Runs in several time zones, see package.json. Walks two years, clock changes included.
  let d = '2026-01-01';
  for (let i = 0; i < 730; i++) {
    assert.equal(clock(instant(d, '08:00')), '08:00', d);
    assert.equal(dateKey(instant(d, '08:00')), d);
    const next = addDays(d, 1);
    assert.ok(next > d);
    d = next;
  }
  assert.equal(d, '2028-01-01');
});

test('small time helpers', () => {
  assert.equal(shiftTime('23:55', 10), '00:05');
  assert.equal(shiftTime('00:00', -5), '23:55');
  assert.equal(weekStart('2026-12-13'), '2026-12-07'); // Sunday belongs to the week that began on Monday
  assert.equal(weekStart('2026-12-07'), '2026-12-07');
});
