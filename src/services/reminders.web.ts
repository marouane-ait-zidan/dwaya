// Browsers cannot ring while closed. The preview says so instead of pretending.
import type { AlertMode, Lang } from '../core/types';
import type { Repo } from '../db/repo';
import type { ReminderHealth, ReminderResponse } from './reminders';

export async function syncReminders(_repo: Repo) {}
export async function askPermission() { return false; }
export async function reminderHealth(): Promise<ReminderHealth> {
  return { supported: false, allowed: false, canAsk: false, exact: false, vendorBattery: false };
}
export async function askExactAlarms() {}
export async function sendTest(_lang: Lang, _mode: AlertMode) {}
export async function cancelAllReminders() {}
export function onReminderPressed(_handle: (r: ReminderResponse) => void) { return () => {}; }
export async function startBackgroundRefresh() {}
