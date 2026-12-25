// Runs the real reminder service against a stand-in for the phone's notification system.
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import type { Repo } from '../src/db/repo';
import { at, draft, openRepo } from './helpers';

interface Item { identifier: string; content: any; trigger: any }
const phone = { granted: true, scheduled: new Map<string, Item>(), shown: [] as string[], calls: 0, channels: new Map<string, any>() };
let press: ((r: any) => void) | null = null;
let last: any = null;

mock.module('react-native', { namedExports: { Platform: { OS: 'android' } } });
mock.module('expo-task-manager', { namedExports: { defineTask() {} } });
mock.module('expo-background-task', { namedExports: { BackgroundTaskResult: {}, BackgroundTaskStatus: {} } });
mock.module('../src/db/open', { namedExports: { openRepo() {} } });
mock.module('expo-notifications', {
  namedExports: {
    AndroidNotificationPriority: { MAX: 'max' }, AndroidImportance: { MAX: 7 }, AndroidNotificationVisibility: { PUBLIC: 1 },
    AndroidAudioUsage: { ALARM: 4 }, AndroidAudioContentType: { SONIFICATION: 4 }, SchedulableTriggerInputTypes: { DATE: 'date' },
    setNotificationHandler() {},
    getPermissionsAsync: async () => ({ granted: phone.granted, canAskAgain: true }),
    setNotificationChannelAsync: async (id: string, c: any) => { phone.channels.set(id, c); },
    setNotificationCategoryAsync: async () => {},
    getAllScheduledNotificationsAsync: async () => [...phone.scheduled.values()],
    scheduleNotificationAsync: async (r: Item) => { phone.calls++; phone.scheduled.set(r.identifier, r); },
    cancelScheduledNotificationAsync: async (id: string) => { phone.calls++; phone.scheduled.delete(id); },
    getPresentedNotificationsAsync: async () => phone.shown.map((id) => ({ request: { identifier: id, content: { data: { doseIds: [id] } } } })),
    dismissNotificationAsync: async (id: string) => { phone.shown = phone.shown.filter((x) => x !== id); },
    getLastNotificationResponse: () => last,
    clearLastNotificationResponse: () => { last = null; },
    addNotificationResponseReceivedListener: (f: any) => { press = f; return { remove() { press = null; } }; },
  },
});

const day = '2026-12-10';
const service = import('../src/services/reminders');

async function setup(): Promise<Repo> {
  phone.scheduled.clear(); phone.shown = []; phone.granted = true;
  const r = await openRepo();
  await r.addMed(draft({ times: ['08:00', '20:00'] }), at(`${day} 06:00`));
  return r;
}
const ringing = () => [...phone.scheduled.values()].filter((x) => x.trigger.date < at(`${day} 23:59`)).length;

test('opening the app many times never schedules a reminder twice', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: at(`${day} 06:00`) });
  const { syncReminders } = await service;
  const r = await setup();
  await Promise.all([syncReminders(r), syncReminders(r), syncReminders(r)]);
  assert.equal(ringing(), 8);
  const before = phone.calls;
  await syncReminders(r);
  assert.equal(phone.calls, before, 'nothing to do the second time');
  assert.ok([...phone.scheduled.values()].every((x) => x.trigger.delivery === 'alarmClock' && x.trigger.channelId === 'meds-both-v1'));
});

test('confirming a dose silences it and clears it from the screen', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: at(`${day} 08:01`) });
  const { syncReminders } = await service;
  const r = await setup();
  await syncReminders(r);
  assert.equal(ringing(), 3 + 4);
  const [d] = await r.doses(day, day);
  phone.shown = [d.id];
  await r.take(d.id, Date.now());
  await syncReminders(r);
  assert.equal(ringing(), 4);
  assert.deepEqual(phone.shown, []);
});

test('changing the sound setting moves every reminder to the matching channel', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: at(`${day} 06:00`) });
  const { syncReminders } = await service;
  const r = await setup();
  await syncReminders(r);
  const n = phone.scheduled.size;
  await r.saveSettings({ alertMode: 'vibrate' });
  await syncReminders(r);
  assert.equal(phone.scheduled.size, n);
  assert.ok([...phone.scheduled.values()].every((x) => x.trigger.channelId === 'meds-vibrate-v1' && x.content.sound === false));
  assert.equal(phone.channels.get('meds-vibrate-v1').sound, null);
});

test('without permission nothing is scheduled and nothing breaks', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: at(`${day} 06:00`) });
  const { syncReminders } = await service;
  const r = await setup();
  phone.granted = false;
  await syncReminders(r);
  assert.equal(phone.scheduled.size, 0);
});

test('the press that opened the app is handled exactly once', async () => {
  const { onReminderPressed } = await service;
  const response = { actionIdentifier: 'taken', notification: { date: 5, request: { identifier: 'r-1', content: { data: { doseIds: ['x'] } } } } };
  last = response;
  const got: any[] = [];
  const stop = onReminderPressed((r) => got.push(r));
  press!(response); // Android can deliver the same press again through the listener
  assert.equal(got.length, 1);
  assert.deepEqual([got[0].action, got[0].doseIds], ['taken', ['x']]);
  stop();
});
