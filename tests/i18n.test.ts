import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dictionaries, medLabel, plain, planTexts } from '../src/i18n';
import { reportHtml } from '../src/core/report';
import type { Lang, MedForm } from '../src/core/types';
import { at, draft, openRepo } from './helpers';

const langs = Object.keys(dictionaries) as Lang[];

function walk(a: any, b: any, path: string) {
  assert.equal(typeof a, typeof b, path);
  if (typeof a === 'string') assert.ok(path.endsWith('food.any') || b.trim().length > 0, `${path} is empty`);
  if (a && typeof a === 'object') {
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), path);
    for (const k of Object.keys(a)) walk(a[k], b[k], `${path}.${k}`);
  }
}

test('every language has every text', () => {
  for (const l of langs) walk(dictionaries.fr, dictionaries[l], l);
});

test('doses read naturally', () => {
  const forms: MedForm[] = ['tablet', 'oval', 'capsule', 'syrup', 'drops', 'injection', 'inhaler', 'cream', 'sachet'];
  for (const l of langs) for (const f of forms) for (const q of [0.5, 1, 1.5, 2, 3, 12]) {
    assert.ok(!/undefined|NaN/.test(dictionaries[l].qty(f, q)));
  }
  assert.equal(dictionaries.fr.qty('tablet', 1.5), '1 ½ comprimé');
  assert.equal(dictionaries.fr.qty('drops', 3), '3 gouttes');
  assert.equal(dictionaries.ary.qty('tablet', 2), 'جوج حبات');
  assert.equal(dictionaries.ary.qty('tablet', 1.5), 'حبة وحدة ونص');
  assert.equal(dictionaries.ar.qty('drops', 20), '20 قطرة');
});

test('hidden names never reach the notification', async () => {
  const r = await openRepo();
  await r.addMed(draft({ name: 'Secret' }), at('2026-12-10 06:00'));
  const doses = await r.doses('2026-12-10', '2026-12-10');
  for (const l of langs) for (const kind of ['dose', 'again', 'unconfirmed'] as const) {
    const x = planTexts(dictionaries[l], l !== 'fr');
    assert.ok(!(x.title(kind, doses, '08:00', true) + x.body(kind, doses, '08:00', true)).includes('Secret'));
    assert.ok(x.body(kind, doses, '08:00', false).includes('Secret'));
  }
  assert.equal(plain(medLabel(doses[0])), 'Secret 850 mg');
});

test('the doctor report is factual and safe', async () => {
  const r = await openRepo();
  const id = await r.addMed(draft({ name: '<b>X</b>', times: ['08:00', '20:00'] }), at('2026-12-09 06:00'));
  const [a] = await r.doses('2026-12-09', '2026-12-09');
  await r.take(a.id, at('2026-12-09 08:04'));
  const now = at('2026-12-10 08:10');
  await r.sync(now);
  const html = reportHtml({
    name: 'F & Z', note: '', contacts: [], meds: [(await r.med(id))!], doses: await r.doses('2026-12-09', '2026-12-10'),
    from: '2026-12-09', to: '2026-12-10', now, alertDelay: 60,
  });
  assert.ok(!html.includes('<b>X</b>') && !html.includes('F & Z'), 'names are escaped');
  assert.ok(html.includes('à 08:04'));
  assert.ok(html.includes('1 / 2'), 'a dose that is due right now is not counted yet');
  assert.ok(!html.includes('EXEMPLE'));
});
