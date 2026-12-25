import { dosesOn, isScheduledOn } from '../core/doses';
import { addDays, dateKey, instant, MIN } from '../core/time';
import {
  DEFAULT_SETTINGS,
  type Contact,
  type DateKey,
  type Dose,
  type Med,
  type MedDraft,
  type Settings,
} from '../core/types';

export type Param = string | number | null;

/** The few calls the app needs from SQLite. Implemented by expo-sqlite, sql.js and node:sqlite. */
export interface Driver {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: Param[]): Promise<{ changes: number }>;
  all<T>(sql: string, params?: Param[]): Promise<T[]>;
}

const MIGRATIONS = [
  `CREATE TABLE meds (
     id TEXT PRIMARY KEY, name TEXT NOT NULL, strength TEXT NOT NULL, form TEXT NOT NULL, color TEXT NOT NULL,
     photo TEXT, qty REAL NOT NULL, food TEXT NOT NULL, note TEXT NOT NULL, days INTEGER NOT NULL,
     start_date TEXT NOT NULL, end_date TEXT, is_demo INTEGER NOT NULL, archived_at INTEGER, created_at INTEGER NOT NULL
   );
   CREATE TABLE med_times (
     med_id TEXT NOT NULL REFERENCES meds(id) ON DELETE CASCADE, time TEXT NOT NULL, since INTEGER NOT NULL,
     PRIMARY KEY (med_id, time)
   );
   CREATE TABLE doses (
     id TEXT PRIMARY KEY, med_id TEXT NOT NULL REFERENCES meds(id) ON DELETE CASCADE,
     date TEXT NOT NULL, time TEXT NOT NULL,
     status TEXT NOT NULL CHECK (status IN ('pending','taken','skipped')),
     confirmed_at INTEGER, snoozed_until INTEGER,
     med_name TEXT NOT NULL, strength TEXT NOT NULL, form TEXT NOT NULL, qty REAL NOT NULL, is_demo INTEGER NOT NULL,
     CHECK (status <> 'taken' OR confirmed_at IS NOT NULL)
   );
   CREATE INDEX doses_by_date ON doses(date);
   CREATE TABLE contacts (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, pos INTEGER NOT NULL);
   CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);`,
];

interface MedRow {
  id: string; name: string; strength: string; form: Med['form']; color: Med['color']; photo: string | null;
  qty: number; food: Med['food']; note: string; days: number; start_date: string; end_date: string | null;
  is_demo: number; archived_at: number | null; created_at: number;
}
interface DoseRow {
  id: string; med_id: string; date: string; time: string; status: Dose['status']; confirmed_at: number | null;
  snoozed_until: number | null; med_name: string; strength: string; form: Dose['form']; qty: number; is_demo: number;
}

const toDose = (r: DoseRow): Dose => ({
  id: r.id, medId: r.med_id, date: r.date, time: r.time, status: r.status, confirmedAt: r.confirmed_at,
  snoozedUntil: r.snoozed_until, medName: r.med_name, strength: r.strength, form: r.form, qty: r.qty,
  isDemo: r.is_demo === 1,
});

export type TakeResult = { result: 'saved' | 'already' | 'missing'; dose: Dose | null };

export class Repo {
  private queue: Promise<unknown> = Promise.resolve();

  private constructor(private db: Driver, private newId: () => string) {}

  static async open(db: Driver, newId: () => string): Promise<Repo> {
    const repo = new Repo(db, newId);
    await db.exec('PRAGMA foreign_keys = ON');
    const [{ user_version: from }] = await db.all<{ user_version: number }>('PRAGMA user_version');
    for (let v = from; v < MIGRATIONS.length; v++) {
      await repo.write(async () => {
        await db.exec(MIGRATIONS[v]);
        await db.exec(`PRAGMA user_version = ${v + 1}`);
      });
    }
    return repo;
  }

  /** One write at a time, each all-or-nothing: two quick taps can never interleave. */
  private write<T>(job: () => Promise<T>): Promise<T> {
    const next = this.queue.then(async () => {
      await this.db.exec('BEGIN IMMEDIATE');
      try {
        const out = await job();
        await this.db.exec('COMMIT');
        return out;
      } catch (e) {
        await this.db.exec('ROLLBACK').catch(() => {});
        throw e;
      }
    });
    this.queue = next.catch(() => {});
    return next;
  }

  /** Reads wait for running writes, so they never see half of one. */
  private read<T>(job: () => Promise<T>): Promise<T> {
    const next = this.queue.then(job);
    this.queue = next.catch(() => {});
    return next;
  }

  // ---------- Settings ----------

  settings(): Promise<Settings> {
    return this.read(async () => {
      const rows = await this.db.all<{ key: string; value: string }>("SELECT key, value FROM kv WHERE key LIKE 's.%'");
      const saved = Object.fromEntries(rows.map((r) => [r.key.slice(2), JSON.parse(r.value)]));
      return { ...DEFAULT_SETTINGS, ...saved };
    });
  }

  saveSettings(patch: Partial<Settings>): Promise<void> {
    return this.write(async () => {
      for (const [k, v] of Object.entries(patch)) await this.setKv(`s.${k}`, JSON.stringify(v));
    });
  }

  private async setKv(key: string, value: string) {
    await this.db.run('INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, value]);
  }

  // ---------- Medicines ----------

  private async loadMeds(where = 'archived_at IS NULL', params: Param[] = []): Promise<Med[]> {
    const rows = await this.db.all<MedRow>(`SELECT * FROM meds WHERE ${where} ORDER BY name COLLATE NOCASE`, params);
    const times = await this.db.all<{ med_id: string; time: string; since: number }>('SELECT * FROM med_times ORDER BY time');
    return rows.map((r) => ({
      id: r.id, name: r.name, strength: r.strength, form: r.form, color: r.color, photo: r.photo, qty: r.qty,
      food: r.food, note: r.note, days: r.days, startDate: r.start_date, endDate: r.end_date,
      isDemo: r.is_demo === 1, archivedAt: r.archived_at, createdAt: r.created_at,
      times: times.filter((t) => t.med_id === r.id).map(({ time, since }) => ({ time, since })),
    }));
  }

  meds(): Promise<Med[]> {
    return this.read(() => this.loadMeds());
  }

  /** Includes stopped medicines, whose past doses are still in the history. */
  med(id: string): Promise<Med | null> {
    return this.read(async () => (await this.loadMeds('id = ?', [id]))[0] ?? null);
  }

  addMed(draft: MedDraft, now: number, isDemo = false): Promise<string> {
    return this.write(async () => {
      if (!isDemo) await this.db.run('DELETE FROM meds WHERE is_demo = 1');
      const id = await this.insertMed(draft, now, isDemo);
      await this.fill(now);
      return id;
    });
  }

  private async insertMed(m: MedDraft, now: number, isDemo: boolean, since = now): Promise<string> {
    const id = this.newId();
    await this.db.run(
      `INSERT INTO meds (id,name,strength,form,color,photo,qty,food,note,days,start_date,end_date,is_demo,archived_at,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,?)`,
      [id, m.name, m.strength, m.form, m.color, m.photo, m.qty, m.food, m.note, m.days, m.startDate, m.endDate, isDemo ? 1 : 0, now],
    );
    // A medicine added at 08:02 for 08:00 should still ask about this morning's dose.
    for (const time of new Set(m.times)) {
      await this.db.run('INSERT INTO med_times (med_id,time,since) VALUES (?,?,?)', [id, time, since - 5 * MIN]);
    }
    return id;
  }

  /**
   * Changes a medicine without rewriting the past.
   * Returns true when new times only start tomorrow, because a dose that was moved is already taken today.
   */
  updateMed(id: string, m: MedDraft, now: number): Promise<{ startsTomorrow: boolean }> {
    return this.write(async () => {
      await this.fill(now); // Freeze everything up to now under the old schedule first.
      const today = dateKey(now);
      const [before] = await this.loadMeds('id = ?', [id]);
      const old = before.times;
      const removed = old.map((t) => t.time).filter((t) => !m.times.includes(t));
      const added = m.times.filter((t) => !old.some((o) => o.time === t));
      const todays = (await this.db.all<DoseRow>('SELECT * FROM doses WHERE med_id = ? AND date = ?', [id, today])).map(toDose);

      // 20:00 was taken and is now moved to 21:00: asking again tonight could cause a double dose.
      const startsTomorrow = added.length > 0 && todays.some((d) => removed.includes(d.time) && d.status !== 'pending');
      const since = startsTomorrow ? instant(addDays(today, 1), '00:00') : now - 5 * MIN;

      await this.db.run(
        `UPDATE meds SET name=?,strength=?,form=?,color=?,photo=?,qty=?,food=?,note=?,days=?,start_date=?,end_date=? WHERE id=?`,
        [m.name, m.strength, m.form, m.color, m.photo, m.qty, m.food, m.note, m.days, m.startDate, m.endDate, id],
      );
      for (const t of removed) await this.db.run('DELETE FROM med_times WHERE med_id = ? AND time = ?', [id, t]);
      for (const t of new Set(added)) await this.db.run('INSERT INTO med_times (med_id,time,since) VALUES (?,?,?)', [id, t, since]);
      if (!isScheduledOn(before, today)) {
        // Today was not a dose day until this edit: do not invent this morning's dose.
        await this.db.run('UPDATE med_times SET since = MAX(since, ?) WHERE med_id = ?', [now - 5 * MIN, id]);
      }

      for (const d of todays) {
        if (d.status !== 'pending') continue;
        const future = instant(d.date, d.time) > now;
        // Future doses are rebuilt below. A dose already due disappears only if it was moved to another time.
        if (future || (removed.includes(d.time) && added.length > 0)) await this.db.run('DELETE FROM doses WHERE id = ?', [d.id]);
        else await this.db.run('UPDATE doses SET med_name=?,strength=?,form=?,qty=? WHERE id=?', [m.name, m.strength, m.form, m.qty, d.id]);
      }
      await this.setKv('filledThrough', addDays(today, -1));
      await this.fill(now);
      return { startsTomorrow };
    });
  }

  /** Stops reminders. Past doses stay in the history; unanswered future ones go. */
  stopMed(id: string, now: number): Promise<void> {
    return this.write(async () => {
      await this.fill(now);
      await this.db.run('UPDATE meds SET archived_at = ? WHERE id = ?', [now, id]);
      const open = await this.db.all<DoseRow>("SELECT * FROM doses WHERE med_id = ? AND status = 'pending' AND date >= ?", [id, dateKey(now)]);
      for (const d of open) if (instant(d.date, d.time) > now) await this.db.run('DELETE FROM doses WHERE id = ?', [d.id]);
      // Added by mistake and never due: nothing worth keeping.
      await this.db.run('DELETE FROM meds WHERE id = ? AND NOT EXISTS (SELECT 1 FROM doses WHERE med_id = ?)', [id, id]);
    });
  }

  // ---------- Doses ----------

  /** Creates the dose rows that should exist up to today. Safe to call at any time, any number of times. */
  sync(now: number): Promise<void> {
    return this.write(() => this.fill(now));
  }

  private async fill(now: number): Promise<void> {
    const today = dateKey(now);
    const [last] = await this.db.all<{ value: string }>("SELECT value FROM kv WHERE key = 'filledThrough'");
    const meds = await this.loadMeds();
    let from: DateKey = last ? addDays(last.value, 1) : today;
    if (from > today) from = today; // Same day again, or the phone's clock went back.
    for (let day = from; day <= today; day = addDays(day, 1)) {
      for (const m of meds) for (const d of dosesOn(m, day)) await this.insertDose(d);
    }
    await this.setKv('filledThrough', today);
  }

  private async insertDose(d: Dose) {
    await this.db.run(
      `INSERT OR IGNORE INTO doses (id,med_id,date,time,status,confirmed_at,snoozed_until,med_name,strength,form,qty,is_demo)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [d.id, d.medId, d.date, d.time, d.status, d.confirmedAt, d.snoozedUntil, d.medName, d.strength, d.form, d.qty, d.isDemo ? 1 : 0],
    );
  }

  doses(from: DateKey, to: DateKey): Promise<Dose[]> {
    return this.read(async () =>
      (await this.db.all<DoseRow>('SELECT * FROM doses WHERE date BETWEEN ? AND ? ORDER BY date, time, med_name', [from, to])).map(toDose),
    );
  }

  firstDay(): Promise<DateKey | null> {
    return this.read(async () => (await this.db.all<{ d: string | null }>('SELECT MIN(date) AS d FROM doses'))[0].d);
  }

  private async getDose(id: string): Promise<Dose | null> {
    const [row] = await this.db.all<DoseRow>('SELECT * FROM doses WHERE id = ?', [id]);
    return row ? toDose(row) : null;
  }

  dose(id: string): Promise<Dose | null> {
    return this.read(() => this.getDose(id));
  }

  /** Only a pending dose can become taken, so a second tap changes nothing. */
  take(id: string, now: number): Promise<TakeResult> {
    return this.write(async () => {
      const { changes } = await this.db.run(
        "UPDATE doses SET status='taken', confirmed_at=?, snoozed_until=NULL WHERE id=? AND status='pending'", [now, id]);
      const dose = await this.getDose(id);
      return { result: changes ? 'saved' : dose?.status === 'taken' ? 'already' : 'missing', dose };
    });
  }

  skip(id: string, now: number): Promise<void> {
    return this.write(async () => {
      await this.db.run("UPDATE doses SET status='skipped', confirmed_at=?, snoozed_until=NULL WHERE id=? AND status='pending'", [now, id]);
    });
  }

  /** Correction: the dose goes back to "waiting for an answer". */
  undo(id: string): Promise<void> {
    return this.write(async () => {
      await this.db.run("UPDATE doses SET status='pending', confirmed_at=NULL, snoozed_until=NULL WHERE id=?", [id]);
    });
  }

  snooze(ids: string[], until: number): Promise<void> {
    return this.write(async () => {
      for (const id of ids) await this.db.run("UPDATE doses SET snoozed_until=? WHERE id=? AND status='pending'", [until, id]);
    });
  }

  // ---------- Contacts ----------

  contacts(): Promise<Contact[]> {
    return this.read(() => this.db.all<Contact>('SELECT id, kind, name, phone FROM contacts ORDER BY pos'));
  }

  saveContact(c: Omit<Contact, 'id'> & { id?: string }): Promise<void> {
    return this.write(async () => {
      await this.db.run(
        `INSERT INTO contacts (id,kind,name,phone,pos) VALUES (?,?,?,?,(SELECT COALESCE(MAX(pos),0)+1 FROM contacts))
         ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, name=excluded.name, phone=excluded.phone`,
        [c.id ?? this.newId(), c.kind, c.name, c.phone]);
    });
  }

  deleteContact(id: string): Promise<void> {
    return this.write(async () => {
      await this.db.run('DELETE FROM contacts WHERE id = ?', [id]);
    });
  }

  // ---------- Demo data ----------

  /** Loads marked sample data. Refuses when real medicines exist, so the two can never mix. */
  loadDemo(drafts: { med: MedDraft; missed: number[] }[], historyDays: number, now: number): Promise<boolean> {
    return this.write(async () => {
      const [{ n }] = await this.db.all<{ n: number }>('SELECT COUNT(*) AS n FROM meds');
      if (n > 0) return false;
      const today = dateKey(now);
      for (const { med, missed } of drafts) {
        const id = await this.insertMed(med, now, true, instant(med.startDate, '00:00'));
        const [full] = await this.loadMeds('id = ?', [id]);
        for (let i = historyDays; i >= 0; i--) {
          const day = addDays(today, -i);
          for (const d of dosesOn(full, day)) {
            const at = instant(d.date, d.time);
            const answered = at < now - 10 * MIN && !missed.includes(i);
            await this.insertDose(answered ? { ...d, status: 'taken', confirmedAt: Math.min(at + ((i * 7) % 12) * MIN, now) } : d);
          }
        }
      }
      await this.setKv('filledThrough', today);
      return true;
    });
  }

  clearDemo(): Promise<void> {
    return this.write(async () => {
      await this.db.run('DELETE FROM meds WHERE is_demo = 1');
    });
  }

  eraseAll(): Promise<void> {
    return this.write(async () => {
      for (const t of ['doses', 'med_times', 'meds', 'contacts', 'kv']) await this.db.run(`DELETE FROM ${t}`);
    });
  }
}

