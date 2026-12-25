import type { DayPart } from '../core/time';
import type { DoseState } from '../core/types';

export const color = {
  ink: '#10243B',
  soft: '#44566C',
  line: '#8896A6',
  hair: '#D6DDE4',
  paper: '#FFFFFF',
  ground: '#F1F5F4',
  green: '#0A6B3D',
  blue: '#1D4FB8',
  orange: '#B54708',
  red: '#B3261E',
  white: '#FFFFFF',
};

/** Colour is never the only sign: every state also has its own icon and word. */
export const tone = {
  green: { fill: color.green, wash: '#DCF2E5', ink: '#07502D' },
  blue: { fill: color.blue, wash: '#E1EBFD', ink: '#173F94' },
  orange: { fill: color.orange, wash: '#FFEBD6', ink: '#7A2E00' },
  red: { fill: color.red, wash: '#FDE4E1', ink: '#8A1A13' },
  plain: { fill: color.ink, wash: '#E6EBF0', ink: color.ink },
};
export type Tone = keyof typeof tone;

export const stateTone: Record<DoseState, Tone> = {
  taken: 'green',
  upcoming: 'blue',
  due: 'blue',
  snoozed: 'blue',
  unconfirmed: 'orange',
  skipped: 'red',
};

/** The top of the home screen follows the sky, so the time of day is felt before it is read. */
export const sky: Record<DayPart, { back: string; ink: string; disc: string; glow: string }> = {
  morning: { back: '#FFD97F', ink: '#3B2600', disc: '#FF9F1C', glow: '#FFE7AE' },
  noon: { back: '#B9E1F6', ink: '#0B2F47', disc: '#FFC93C', glow: '#DBF1FC' },
  evening: { back: '#FFC49B', ink: '#4A1D05', disc: '#E8590C', glow: '#FFDCC2' },
  night: { back: '#1F2E63', ink: '#FFFFFF', disc: '#F7E7B4', glow: '#34468A' },
};

export const font = { regular: 'Readex-Regular', semi: 'Readex-SemiBold', bold: 'Readex-Bold' };

/** Nothing meant to be read is smaller than 18 (only the seven day names in the week strip are). */
export const size = { note: 18, body: 20, lead: 23, title: 28, hero: 34 };
export const space = { xs: 6, s: 10, m: 16, l: 24, xl: 36 };
export const radius = { s: 14, m: 20, l: 28 };
/** Minimum height of anything that can be pressed. */
export const touch = 64;
