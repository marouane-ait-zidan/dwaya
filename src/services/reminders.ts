import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { fingerprint, planReminders, reconcile, type PlannedReminder } from '../core/plan';
import { addDays, dateKey } from '../core/time';
import type { AlertMode, Lang } from '../core/types';
import type { Repo } from '../db/repo';
import { openRepo } from '../db/open';
import { dictionaries, isRtl, planTexts } from '../i18n';

const LIMIT = Platform.OS === 'ios' ? 60 : 300;
const SOUND = 'reminder.wav';
const TEST_ID = 'test-sound';
const REFRESH_TASK = 'dwaya-refresh-reminders';
const VIBRATION = [0, 700, 400, 700, 400, 700];

export type ReminderAction = 'taken' | 'later' | 'open';
export interface ReminderResponse { key: string; action: ReminderAction; doseIds: string[] }
export interface ReminderHealth { supported: boolean; allowed: boolean; canAsk: boolean; exact: boolean; vendorBattery: boolean }

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
    priority: Notifications.AndroidNotificationPriority.MAX,
  }),
});

const channelId = (mode: AlertMode) => `meds-${mode}-v1`;

/** Android fixes sound and vibration when a channel is created, so each mode has its own channel. */
async function prepare(lang: Lang) {
  const t = dictionaries[lang];
  if (Platform.OS === 'android') {
    const detail: Record<AlertMode, string> = { both: t.both, sound: t.soundOnly, vibrate: t.vibrateOnly };
    for (const mode of ['both', 'sound', 'vibrate'] as const) {
      await Notifications.setNotificationChannelAsync(channelId(mode), {
        name: `${t.nChannel} (${detail[mode]})`,
        importance: Notifications.AndroidImportance.MAX,
        sound: mode === 'vibrate' ? null : SOUND,
        enableVibrate: mode !== 'sound',
        vibrationPattern: mode === 'sound' ? null : VIBRATION,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        audioAttributes: {
          usage: Notifications.AndroidAudioUsage.ALARM,
          contentType: Notifications.AndroidAudioContentType.SONIFICATION,
        },
      });
    }
  }
  // Both buttons open the app, so the person always sees the big confirmation.
  const button = (identifier: ReminderAction, buttonTitle: string) => ({
    identifier, buttonTitle, options: { opensAppToForeground: true },
  });
  await Notifications.setNotificationCategoryAsync('one', [button('taken', t.took), button('later', t.later)]);
  await Notifications.setNotificationCategoryAsync('many', [button('open', t.seeNext), button('later', t.later)]);
}

function content(r: PlannedReminder): Notifications.NotificationContentInput {
  return {
    title: r.title,
    body: r.body,
    data: { fp: fingerprint(r), doseIds: r.doseIds, kind: r.kind },
    categoryIdentifier: r.category === 'none' ? undefined : r.category,
    sound: r.channel === 'vibrate' ? false : SOUND,
    vibrate: r.channel === 'sound' ? undefined : VIBRATION,
    priority: Notifications.AndroidNotificationPriority.MAX,
    interruptionLevel: 'timeSensitive',
    color: '#0A6B3D',
  };
}

const trigger = (at: number, mode: AlertMode): Notifications.DateTriggerInput => ({
  type: Notifications.SchedulableTriggerInputTypes.DATE,
  date: at,
  channelId: channelId(mode),
  // Alarm-clock alarms are not delayed by battery saving (HONOR, Huawei, Xiaomi, Samsung…).
  delivery: 'alarmClock',
});

let running: Promise<void> = Promise.resolve();

/** Makes the phone's scheduled notifications match the database. One run at a time. */
export function syncReminders(repo: Repo): Promise<void> {
  running = running.catch(() => {}).then(() => run(repo));
  return running;
}

async function run(repo: Repo) {
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;
  const now = Date.now();
  const today = dateKey(now);
  const s = await repo.settings();
  await prepare(s.lang);
  const stored = await repo.doses(addDays(today, -1), today);
  const wanted = planReminders(await repo.meds(), stored, now, planTexts(dictionaries[s.lang], isRtl(s.lang)), { ...s, limit: LIMIT });

  const existing = (await Notifications.getAllScheduledNotificationsAsync())
    .filter((n) => n.identifier !== TEST_ID)
    .map((n) => ({ id: n.identifier, fp: (n.content.data?.fp as string | undefined) ?? null }));
  const { cancel, schedule } = reconcile(wanted, existing);
  for (const id of cancel) await Notifications.cancelScheduledNotificationAsync(id);
  for (const r of schedule) {
    if (r.at <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({ identifier: r.id, content: content(r), trigger: trigger(r.at, r.channel) });
  }

  // Remove notifications still on the screen once every dose they mention has an answer.
  const open = new Set(stored.filter((d) => d.status === 'pending').map((d) => d.id));
  for (const n of await Notifications.getPresentedNotificationsAsync()) {
    const ids = n.request.content.data?.doseIds;
    if (Array.isArray(ids) && ids.length && !ids.some((id) => open.has(id))) {
      await Notifications.dismissNotificationAsync(n.request.identifier);
    }
  }
}

export async function askPermission(): Promise<boolean> {
  const { granted } = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return granted;
}

export async function reminderHealth(): Promise<ReminderHealth> {
  const p = await Notifications.getPermissionsAsync();
  const exact = Platform.OS === 'android' ? (await Notifications.getExactAlarmPermissionsAsync()).granted : true;
  return { supported: true, allowed: p.granted, canAsk: p.canAskAgain, exact, vendorBattery: Platform.OS === 'android' };
}

export async function askExactAlarms(): Promise<void> {
  await Notifications.requestExactAlarmPermissionsAsync();
}

export async function sendTest(lang: Lang, mode: AlertMode): Promise<void> {
  await prepare(lang);
  const t = dictionaries[lang];
  await Notifications.scheduleNotificationAsync({
    identifier: TEST_ID,
    content: {
      title: t.nTestTitle, body: t.nTestBody, sound: mode === 'vibrate' ? false : SOUND,
      vibrate: mode === 'sound' ? undefined : VIBRATION, interruptionLevel: 'timeSensitive',
    },
    trigger: trigger(Date.now() + 10_000, mode),
  });
}

export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

function read(r: Notifications.NotificationResponse): ReminderResponse {
  const { identifier, content: c } = r.notification.request;
  const action = r.actionIdentifier === 'taken' || r.actionIdentifier === 'later' ? r.actionIdentifier : 'open';
  const ids = c.data?.doseIds;
  return { key: `${identifier}/${r.notification.date}/${action}`, action, doseIds: Array.isArray(ids) ? (ids as string[]) : [] };
}

/** Reports each pressed notification once, including the one that started the app. */
export function onReminderPressed(handle: (r: ReminderResponse) => void): () => void {
  let lastKey = '';
  const once = (r: Notifications.NotificationResponse) => {
    const item = read(r);
    if (item.key === lastKey) return;
    lastKey = item.key;
    Notifications.clearLastNotificationResponse();
    handle(item);
  };
  const first = Notifications.getLastNotificationResponse();
  if (first) once(first);
  const sub = Notifications.addNotificationResponseReceivedListener(once);
  return () => sub.remove();
}

// Keeps two weeks of reminders ready even when nobody opens the app, and follows time zone changes.
TaskManager.defineTask(REFRESH_TASK, async () => {
  try {
    const repo = await openRepo();
    await repo.sync(Date.now());
    await syncReminders(repo);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function startBackgroundRefresh(): Promise<void> {
  if ((await BackgroundTask.getStatusAsync()) !== BackgroundTask.BackgroundTaskStatus.Available) return;
  await BackgroundTask.registerTaskAsync(REFRESH_TASK, { minimumInterval: 6 * 60 });
}
