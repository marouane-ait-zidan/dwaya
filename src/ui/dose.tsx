import { Pressable, View } from 'react-native';
import { doseState } from '../core/doses';
import type { Dose, DoseState } from '../core/types';
import { medLabel } from '../i18n';
import { useApp } from '../state/AppContext';
import { Icon, type IconName } from './Icon';
import { Row, Txt, useDir } from './kit';
import { MedArt } from './MedArt';
import { color, radius, space, stateTone, tone } from './theme';

export const stateIcon: Record<DoseState, IconName> = {
  taken: 'check', skipped: 'cross', upcoming: 'clock', due: 'bell', snoozed: 'later', unconfirmed: 'question',
};

export function StateTag({ state }: { state: DoseState }) {
  const { t } = useApp();
  const c = tone[stateTone[state]];
  return (
    <Row gap={6} style={{ backgroundColor: c.wash, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 }}>
      <Icon name={stateIcon[state]} color={c.ink} size={20} weight={3} />
      <Txt s="note" w="semi" c={c.ink}>{t.state[state]}</Txt>
    </Row>
  );
}

export function DoseRow({ dose, onPress }: { dose: Dose; onPress: () => void }) {
  const { t, now, settings, meds } = useApp();
  const { rtl } = useDir();
  const state = doseState(dose, now, settings.alertDelay);
  const med = meds.find((m) => m.id === dose.medId);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dose.time}, ${medLabel(dose)}, ${t.state[state]}`}
      onPress={onPress}
      style={({ pressed }) => ({ backgroundColor: color.paper, borderRadius: radius.m, padding: space.s, opacity: pressed ? 0.8 : 1 })}
    >
      <Row gap={space.s}>
        <MedArt form={dose.form} color={med?.color ?? 'white'} photo={med?.photo} size={68} />
        <View style={{ flex: 1, gap: 4 }}>
          <Txt w="semi" lines={2}>{medLabel(dose)}</Txt>
          <Row gap={space.s} wrap>
            <Txt w="bold">{dose.time}</Txt>
            <StateTag state={state} />
          </Row>
        </View>
        <Icon name={rtl ? 'back' : 'forward'} color={color.line} size={24} />
      </Row>
    </Pressable>
  );
}

/** One mark per dose, in the order of the day. */
export function DayProgress({ doses }: { doses: Dose[] }) {
  const { t, now, settings } = useApp();
  const done = doses.filter((d) => d.status === 'taken').length;
  const px = doses.length > 4 ? 28 : 34;
  return (
    <View accessible accessibilityLabel={t.progress(done, doses.length)}>
      <Row gap={space.s} style={{ justifyContent: 'space-between' }}>
        <Txt s="note" w="bold" style={{ flexShrink: 0 }}>{t.progress(done, doses.length)}</Txt>
        <Row gap={6} wrap style={{ flexShrink: 1, justifyContent: 'flex-end' }}>
          {doses.map((d) => {
            const state = doseState(d, now, settings.alertDelay);
            const c = tone[stateTone[state]];
            const solid = state !== 'upcoming';
            return (
              <View key={d.id} style={{ width: px, height: px, borderRadius: px / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: solid ? c.fill : c.wash, borderWidth: solid ? 0 : 2.5, borderColor: c.fill }}>
                <Icon name={stateIcon[state]} color={solid ? color.white : c.ink} size={px * 0.6} weight={3.4} />
              </View>
            );
          })}
        </Row>
      </Row>
    </View>
  );
}
