import type { Contact, DateKey, Dose, Med } from './types';
import { doseState } from './doses';
import { clock, dateKey } from './time';
import { fr } from '../i18n/fr';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const day = (d: DateKey) => d.split('-').reverse().join('/');

export function daysText(days: number): string {
  if (days === 127) return fr.everyDay;
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => days & (1 << d)).map((d) => fr.daysShort[d]).join(', ');
}

/** A plain French page for the doctor. Facts only: no score, no judgement, no advice. */
export function reportHtml(o: {
  name: string; note: string; contacts: Contact[]; meds: Med[]; doses: Dose[]; from: DateKey; to: DateKey; now: number; alertDelay: number;
}): string {
  // Doses whose time has not come yet are not part of what happened.
  const past = o.doses.filter((d) => !['upcoming', 'due', 'snoozed'].includes(doseState(d, o.now, o.alertDelay)));
  const demo = past.some((d) => d.isDemo) || o.meds.some((m) => m.isDemo);
  const label = (d: Dose) => {
    if (d.status === 'taken') {
      const sameDay = dateKey(d.confirmedAt!) === d.date;
      return `<b class="ok">Confirmé</b> à ${clock(d.confirmedAt!)}${sameDay ? '' : ` le ${day(dateKey(d.confirmedAt!))}`}`;
    }
    return d.status === 'skipped' ? '<b class="no">Déclaré non pris</b>' : '<b class="ask">Non confirmé</b>';
  };
  const count = (list: Dose[], s: Dose['status']) => list.filter((d) => d.status === s).length;
  const medRows = o.meds.map((m) => {
    const list = past.filter((d) => d.medId === m.id);
    return `<tr><td dir="auto"><b>${esc(m.name)}</b> ${esc(m.strength)}${m.note ? `<br><small>${esc(m.note)}</small>` : ''}</td>
<td>${esc(fr.qty(m.form, m.qty))}${m.food === 'any' ? '' : `<br><small>${fr.food[m.food]}</small>`}</td>
<td>${m.times.map((t) => t.time).join(', ')}<br><small>${daysText(m.days)}${m.endDate ? `, jusqu'au ${day(m.endDate)}` : ''}</small></td>
<td class="n">${count(list, 'taken')} / ${list.length}</td><td class="n">${count(list, 'pending')}</td><td class="n">${count(list, 'skipped')}</td></tr>`;
  }).join('');
  const dates = [...new Set(past.map((d) => d.date))].sort().reverse();
  const log = dates.map((date) => {
    const list = past.filter((d) => d.date === date);
    return list.map((d, i) =>
      `<tr>${i === 0 ? `<td rowspan="${list.length}">${day(date)}</td>` : ''}<td>${d.time}</td><td dir="auto">${esc(d.medName)} ${esc(d.strength)}</td><td>${label(d)}</td></tr>`,
    ).join('');
  }).join('');
  const doctor = o.contacts.find((c) => c.kind === 'doctor');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Suivi des médicaments</title><style>
@page{margin:16mm 14mm}*{box-sizing:border-box}body{font:12px/1.5 -apple-system,Roboto,"Noto Sans","Noto Naskh Arabic",sans-serif;color:#10243b;margin:0}
h1{font-size:22px;margin:0 0 2px}h2{font-size:15px;margin:22px 0 6px}p{margin:0 0 4px}small{color:#44566c}
table{width:100%;border-collapse:collapse}th{text-align:left;border-bottom:2px solid #10243b;padding:5px 6px 5px 0}td{border-bottom:1px solid #d6dde4;padding:5px 6px 5px 0;vertical-align:top}
tr{page-break-inside:avoid}.n{font-variant-numeric:tabular-nums}.ok{color:#07502d}.ask{color:#7a2e00}.no{color:#8a1a13}
.demo{border:3px solid #b54708;color:#7a2e00;font-weight:700;padding:8px 12px;margin-bottom:14px;font-size:14px}.foot{margin-top:22px;border-top:1px solid #8896a6;padding-top:8px;color:#44566c}
</style></head><body>${demo ? '<div class="demo">EXEMPLE : données fictives, sans valeur médicale</div>' : ''}
<h1>Suivi des médicaments</h1>
${o.name ? `<p dir="auto">Patient : <b>${esc(o.name)}</b></p>` : ''}<p>Du ${day(o.from)} au ${day(o.to)}</p>
${doctor ? `<p dir="auto">Médecin : ${esc(doctor.name)}</p>` : ''}${o.note ? `<p dir="auto">À savoir : ${esc(o.note)}</p>` : ''}
<h2>Médicaments</h2><table><tr><th>Médicament</th><th>Dose</th><th>Horaires</th><th>Confirmées</th><th>Non confirmées</th><th>Déclarées non prises</th></tr>${medRows}</table>
<h2>Détail par jour</h2>${log ? `<table><tr><th>Date</th><th>Heure prévue</th><th>Médicament</th><th>Réponse</th></tr>${log}</table>` : '<p>Aucune prise prévue pendant cette période.</p>'}
<p class="foot">Réponses saisies par le patient ou un proche dans l'application Dwaya. « Non confirmé » signifie que personne n'a répondu : la prise a pu avoir lieu. L'heure indiquée est celle de la réponse. Ce document ne remplace pas un avis médical.</p>
</body></html>`;
}
