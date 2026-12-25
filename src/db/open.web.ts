// Browser preview only (npm run web). The phone app uses open.ts.
import initSqlJs from 'sql.js/dist/sql-asm.js';
import { Repo, type Driver, type Param } from './repo';

const STORE = 'dwaya-preview-db';
let opening: Promise<Repo> | null = null;

const load = (): Uint8Array | undefined => {
  try {
    const text = localStorage.getItem(STORE);
    return text ? Uint8Array.from(atob(text), (c) => c.charCodeAt(0)) : undefined;
  } catch {
    return undefined;
  }
};

async function open(): Promise<Repo> {
  const SQL = await initSqlJs();
  const db = new SQL.Database(load());
  const save = () => {
    try {
      let bin = '';
      for (const b of db.export()) bin += String.fromCharCode(b);
      localStorage.setItem(STORE, btoa(bin));
    } catch {
      // Storage is blocked in this browser: the preview simply forgets on reload.
    }
    db.run('PRAGMA foreign_keys = ON'); // export() resets connection settings
  };
  const driver: Driver = {
    exec: async (sql) => {
      db.exec(sql);
      if (sql === 'COMMIT') save();
    },
    run: async (sql, params: Param[] = []) => {
      db.run(sql, params);
      return { changes: db.getRowsModified() };
    },
    all: async <T,>(sql: string, params: Param[] = []) => {
      const st = db.prepare(sql, params);
      const rows: T[] = [];
      while (st.step()) rows.push(st.getAsObject() as T);
      st.free();
      return rows;
    },
  };
  return Repo.open(driver, () => crypto.randomUUID());
}

export function openRepo(): Promise<Repo> {
  opening ??= open();
  return opening;
}
