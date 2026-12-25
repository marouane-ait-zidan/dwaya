import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { router } from 'expo-router';
import { AppState } from 'react-native';
import { addDays, clock, dateKey, instant, MIN } from '../core/time';
import { DEFAULT_SETTINGS, type Contact, type Dose, type Med, type Settings } from '../core/types';
import { openRepo } from '../db/open';
import type { Repo } from '../db/repo';
import { dictionaries, isRtl, type Dict } from '../i18n';
import { onReminderPressed, startBackgroundRefresh, syncReminders } from '../services/reminders';

/** The full-screen answer shown after a button is pressed. */
export type Feedback =
  | { kind: 'taken' | 'already' | 'skipped'; dose: Dose }
  | { kind: 'later'; until: string };

interface AppValue {
  repo: Repo;
  settings: Settings;
  t: Dict;
  rtl: boolean;
  now: number;
  /** Yesterday and today. */
  doses: Dose[];
  meds: Med[];
  contacts: Contact[];
  /** Goes up after every change, so screens with their own queries know when to read again. */
  version: number;
  feedback: Feedback | null;
  closeFeedback(): void;
  take(id: string): Promise<void>;
  skip(id: string): Promise<void>;
  later(ids: string[]): Promise<void>;
  undo(id: string): Promise<void>;
  save(patch: Partial<Settings>): Promise<void>;
  /** Reads everything again and updates the phone's reminders. Call after any other change. */
  changed(): Promise<void>;
}

const Ctx = createContext<AppValue | null>(null);

export function useApp(): AppValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside AppProvider');
  return v;
}

interface Data { settings: Settings; doses: Dose[]; meds: Med[]; contacts: Contact[] }

export function AppProvider({ children, loading, failed }: {
  children: ReactNode; loading: ReactNode; failed: (retry: () => void) => ReactNode;
}) {
  const [repo, setRepo] = useState<Repo | null>(null);
  const [error, setError] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [now, setNow] = useState(Date.now);
  const [version, setVersion] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const day = useRef('');

  const load = useCallback(async (r: Repo) => {
    const at = Date.now();
    const today = dateKey(at);
    await r.sync(at);
    const [settings, doses, meds, contacts] = await Promise.all([r.settings(), r.doses(addDays(today, -1), today), r.meds(), r.contacts()]);
    day.current = today;
    setNow(at);
    setData({ settings, doses, meds, contacts });
    setVersion((v) => v + 1);
  }, []);

  const start = useCallback(async () => {
    setError(false);
    try {
      const r = await openRepo();
      await load(r);
      setRepo(r);
      syncReminders(r).catch(console.warn);
      startBackgroundRefresh().catch(console.warn);
    } catch (e) {
      console.error(e);
      setError(true);
    }
  }, [load]);

  useEffect(() => { start(); }, [start]);

  const changed = useCallback(async () => {
    if (!repo) return;
    await load(repo);
    // A reminder problem must never hide an answer that is already saved.
    syncReminders(repo).catch(console.warn);
  }, [repo, load]);

  // Keep the clock moving; at midnight and on return to the app, read the day again.
  useEffect(() => {
    if (!repo) return;
    const tick = setInterval(() => {
      if (dateKey(Date.now()) !== day.current) changed();
      else setNow(Date.now());
    }, 15_000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') changed();
      else if (s === 'background') setFeedback(null);
    });
    return () => { clearInterval(tick); sub.remove(); };
  }, [repo, changed]);

  const actions = useMemo(() => {
    if (!repo) return null;
    return {
      async take(id: string) {
        const { result, dose } = await repo.take(id, Date.now());
        if (dose && result !== 'missing') setFeedback({ kind: result === 'saved' ? 'taken' : 'already', dose });
        await changed();
      },
      async skip(id: string) {
        await repo.skip(id, Date.now());
        const dose = await repo.dose(id);
        if (dose) setFeedback({ kind: 'skipped', dose });
        await changed();
      },
      async later(ids: string[]) {
        const found = await Promise.all(ids.map((id) => repo.dose(id)));
        if (!found.some((d) => d?.status === 'pending')) {
          // "Later" pressed on an old notification, after the dose was already answered.
          const taken = found.find((d) => d?.status === 'taken');
          if (taken) setFeedback({ kind: 'already', dose: taken });
          return;
        }
        const { snoozeMin } = await repo.settings();
        // Pressed a little early: never ring before the planned time.
        const until = Math.max(Date.now() + snoozeMin * MIN, ...found.map((d) => (d ? instant(d.date, d.time) : 0)));
        await repo.snooze(ids, until);
        setFeedback({ kind: 'later', until: clock(until) });
        await changed();
      },
      async undo(id: string) {
        await repo.undo(id);
        setFeedback(null);
        await changed();
      },
      async save(patch: Partial<Settings>) {
        await repo.saveSettings(patch);
        await changed();
      },
    };
  }, [repo, changed]);

  useEffect(() => {
    if (!repo || !actions) return;
    return onReminderPressed(async ({ action, doseIds }) => {
      await repo.sync(Date.now()); // The dose may belong to a day the app has not opened yet.
      if (action === 'taken' && doseIds.length === 1) await actions.take(doseIds[0]);
      else if (action === 'later' && doseIds.length) await actions.later(doseIds);
      else await changed();
      if ((await repo.settings()).onboarded && router.canDismiss()) router.dismissAll();
      if ((await repo.settings()).onboarded) router.navigate('/today');
    });
  }, [repo, actions, changed]);

  if (error) return failed(start);
  if (!repo || !data || !actions) return loading;
  const { lang } = data.settings ?? DEFAULT_SETTINGS;
  return (
    <Ctx.Provider value={{
      repo, ...data, ...actions, changed, now, version, feedback,
      t: dictionaries[lang], rtl: isRtl(lang), closeFeedback: () => setFeedback(null),
    }}>
      {children}
    </Ctx.Provider>
  );
}
