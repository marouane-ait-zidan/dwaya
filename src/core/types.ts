export type Lang = 'ary' | 'ar' | 'fr';
export type MedForm =
  | 'tablet' | 'oval' | 'capsule' | 'syrup' | 'drops'
  | 'injection' | 'inhaler' | 'cream' | 'sachet';
export type MedColor =
  | 'white' | 'yellow' | 'orange' | 'pink' | 'red' | 'blue' | 'green' | 'brown';
export type Food = 'any' | 'before' | 'with' | 'after';

/** Calendar day in the phone's local time, "YYYY-MM-DD". */
export type DateKey = string;
/** Wall-clock time, "HH:mm". */
export type TimeKey = string;

export interface Med {
  id: string;
  name: string;
  strength: string;
  form: MedForm;
  color: MedColor;
  /** File name inside the private photo folder (never a full path: iOS moves it on update). */
  photo: string | null;
  qty: number;
  food: Food;
  note: string;
  /** Bitmask, bit 0 = Sunday … bit 6 = Saturday. 127 = every day. */
  days: number;
  startDate: DateKey;
  endDate: DateKey | null;
  isDemo: boolean;
  archivedAt: number | null;
  createdAt: number;
  times: MedTime[];
}

export interface MedTime {
  time: TimeKey;
  /** No dose is ever created for an instant before this moment. */
  since: number;
}

export type MedDraft = Pick<
  Med,
  'name' | 'strength' | 'form' | 'color' | 'photo' | 'qty' | 'food' | 'note' | 'days' | 'startDate' | 'endDate'
> & { times: TimeKey[] };

/** What was recorded. "pending" means nobody has answered yet: it never means "missed". */
export type DoseStatus = 'pending' | 'taken' | 'skipped';

export interface Dose {
  /** `${medId}|${date}|${time}`: the same dose always has the same id. */
  id: string;
  medId: string;
  date: DateKey;
  time: TimeKey;
  status: DoseStatus;
  confirmedAt: number | null;
  snoozedUntil: number | null;
  // Copied from the medicine when the dose is created, so history stays true after an edit.
  medName: string;
  strength: string;
  form: MedForm;
  qty: number;
  isDemo: boolean;
}

/** What the screen shows for a dose at a given moment. */
export type DoseState = 'taken' | 'skipped' | 'upcoming' | 'due' | 'snoozed' | 'unconfirmed';

export type ContactKind = 'family' | 'doctor' | 'pharmacy';
export interface Contact {
  id: string;
  kind: ContactKind;
  name: string;
  phone: string;
}

export type AlertMode = 'both' | 'sound' | 'vibrate';

export interface Settings {
  lang: Lang;
  name: string;
  onboarded: boolean;
  alertMode: AlertMode;
  snoozeMin: number;
  /** Minutes after the planned time before an unanswered dose is shown as "not confirmed". */
  alertDelay: number;
  familyAlerts: boolean;
  hideNames: boolean;
  healthNote: string;
}

export const DEFAULT_SETTINGS: Settings = {
  lang: 'ary',
  name: '',
  onboarded: false,
  alertMode: 'both',
  snoozeMin: 10,
  alertDelay: 60,
  familyAlerts: true,
  hideNames: false,
  healthNote: '',
};
