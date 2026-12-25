import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { answeredOnTime, doseState } from '../core/doses';
import { clock } from '../core/time';
import { medLabel } from '../i18n';
import { useApp } from '../state/AppContext';
import { Icon, type IconName } from './Icon';
import { Btn, Txt } from './kit';
import { color, space, tone, type Tone } from './theme';

/**
 * The clear answer after every action: one symbol, one sentence, one way forward.
 * It covers the whole screen and its buttons sleep for a moment, so a second accidental tap does nothing.
 */
export function FeedbackScreen() {
  const { feedback: f, closeFeedback, undo, t, doses, now, settings } = useApp();
  const inset = useSafeAreaInsets();
  const [awake, setAwake] = useState(false);

  useEffect(() => {
    setAwake(false);
    if (!f) return;
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(f.kind === 'taken' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
    const id = setTimeout(() => setAwake(true), 900);
    return () => clearTimeout(id);
  }, [f]);

  if (!f) return null;
  const waiting = doses.filter((d) => doseState(d, now, settings.alertDelay) === 'due').length;
  const view: { icon: IconName; t: Tone; title: string; body: string } =
    f.kind === 'later' ? { icon: 'later', t: 'blue', title: t.laterTitle, body: t.laterBody(f.until) }
    : f.kind === 'taken' ? { icon: 'check', t: 'green', title: t.savedTitle, body: (answeredOnTime(f.dose, settings.alertDelay) ? t.savedAt : t.confirmedLate)(clock(f.dose.confirmedAt!)) }
    : f.kind === 'already' ? { icon: 'check', t: 'green', title: t.alreadyTitle, body: t.alreadyBody(clock(f.dose.confirmedAt!)) }
    : { icon: 'cross', t: 'red', title: t.skippedTitle, body: t.skippedBody };
  const c = tone[view.t];
  const goOn = waiting > 0 && f.kind !== 'later';

  return (
    <Modal visible animationType="none" onRequestClose={closeFeedback} statusBarTranslucent>
      <View accessibilityLiveRegion="assertive" style={{ flex: 1, backgroundColor: c.wash, paddingTop: inset.top, paddingBottom: inset.bottom + space.l, paddingHorizontal: space.l }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: space.m, paddingVertical: space.l }}>
          <View style={{ width: 168, height: 168, borderRadius: 84, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={view.icon} color={color.white} size={104} weight={3} />
          </View>
          <Txt s="hero" w="bold" center heading c={c.ink}>{view.title}</Txt>
          {'dose' in f && <Txt s="lead" w="semi" center>{medLabel(f.dose)}</Txt>}
          <Txt s="lead" center>{view.body}</Txt>
          {goOn && <Txt w="semi" center c={tone.blue.ink}>{t.stillWaiting(waiting)}</Txt>}
        </ScrollView>
        <View style={{ gap: space.s }}>
          {'dose' in f && f.kind !== 'already' && (
            <Btn label={t.mistake} icon="undo" kind="line" disabled={!awake} onPress={() => undo(f.dose.id)} />
          )}
          <Btn big label={goOn ? t.seeNext : t.ok} t={goOn ? 'blue' : 'plain'} disabled={!awake} onPress={closeFeedback} />
        </View>
      </View>
    </Modal>
  );
}
