import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { focusDose, nextDose, sortDoses } from '../../src/core/doses';
import { clock, dateKey, dayPart } from '../../src/core/time';
import type { Dose } from '../../src/core/types';
import { isolate, joinFacts, longDate, medLabel, relativeDate } from '../../src/i18n';
import { askPermission, reminderHealth, type ReminderHealth } from '../../src/services/reminders';
import { openAppSettings } from '../../src/services/phone';
import { useApp } from '../../src/state/AppContext';
import { DayProgress, DoseRow } from '../../src/ui/dose';
import { Btn, Card, Note, Row, Section, Txt } from '../../src/ui/kit';
import { Icon } from '../../src/ui/Icon';
import { MedArt } from '../../src/ui/MedArt';
import { color, radius, size, sky, space, tone } from '../../src/ui/theme';

function Sky() {
  const { t, now, settings } = useApp();
  const inset = useSafeAreaInsets();
  const part = dayPart(now);
  const c = sky[part];
  return (
    <View style={{ backgroundColor: c.back, paddingTop: inset.top + space.s, paddingBottom: space.m, paddingHorizontal: space.m }}>
      <Row>
        <View style={{ flex: 1 }}>
          <Txt s="lead" w="bold" c={c.ink} heading lines={2}>{[t.hello[part], settings.name].filter(Boolean).join(' ')}</Txt>
          <Txt s="note" c={c.ink}>{longDate(t, dateKey(now))}</Txt>
        </View>
        <Txt s="hero" w="bold" c={c.ink}>{clock(now)}</Txt>
        <Svg width={56} height={56} viewBox="0 0 56 56" aria-hidden accessibilityElementsHidden importantForAccessibility="no">
          <Circle cx={28} cy={28} r={28} fill={c.glow} />
          <Circle cx={28} cy={28} r={17} fill={c.disc} />
          {part === 'night' && <Circle cx={36} cy={23} r={14} fill={c.glow} />}
        </Svg>
      </Row>
    </View>
  );
}

/** Appears only when the phone would stay silent. */
function RemindersOff() {
  const { t, version, changed } = useApp();
  const [h, setH] = useState<ReminderHealth | null>(null);
  const check = useCallback(() => { reminderHealth().then(setH).catch(() => {}); }, []);
  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => sub.remove();
  }, [check, version]);
  if (!h || !h.supported || h.allowed) return null;
  return (
    <Card back={tone.orange.wash}>
      <Note icon="warning" t="orange">{t.healthBlocked}</Note>
      <Btn label={t.fixIt} t="orange" onPress={async () => {
        if (h.canAsk) { if (await askPermission()) await changed(); check(); } else openAppSettings();
      }} />
    </Card>
  );
}

function MedFace({ dose }: { dose: Dose }) {
  const { t, meds } = useApp();
  const med = meds.find((m) => m.id === dose.medId);
  const { width } = useWindowDimensions();
  // A long name gets slightly smaller letters instead of being cut in the middle of a word.
  const longest = Math.max(...dose.medName.split(/\s+/).map((w) => w.length));
  const nameSize = Math.max(18, Math.min(size.title, Math.floor((width - 186) / (longest * 0.64))));
  return (
    <Row gap={space.m}>
      <MedArt form={dose.form} color={med?.color ?? 'white'} photo={med?.photo} size={108} label={t.forms[dose.form]} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt w="bold" lines={3} style={{ fontSize: nameSize, lineHeight: Math.round(nameSize * 1.4) }}>{dose.medName}</Txt>
        {!!dose.strength && <Txt c={color.soft}>{isolate(dose.strength)}</Txt>}
        <Txt s="lead" w="semi">{t.qty(dose.form, dose.qty)}</Txt>
        {!!med && med.food !== 'any' && (
          <Row gap={6}><Icon name="food" color={color.soft} size={22} /><Txt style={{ flex: 1 }}>{t.food[med.food]}</Txt></Row>
        )}
      </View>
    </Row>
  );
}

export default function Today() {
  const { t, rtl, now, doses, meds, settings, take, later, skip, repo, changed } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const today = dateKey(now);
  const list = sortDoses(doses.filter((d) => d.date === today));
  const focus = focusDose(doses, now, settings.alertDelay);
  const demo = meds.some((m) => m.isDemo);

  const press = (job: () => Promise<void>) => async () => {
    if (busy) return;
    setBusy(true);
    try { await job(); } finally { setBusy(false); }
  };

  const main = () => {
    if (!meds.length && !list.length) {
      return (
        <Card style={{ padding: space.l, gap: space.m, alignItems: 'center' }}>
          <MedArt form="capsule" color="green" size={132} />
          <Txt s="title" w="bold" center heading>{t.emptyTitle}</Txt>
          <Txt center c={color.soft}>{t.emptyHint}</Txt>
          <Btn big label={t.addFirst} icon="plus" t="blue" style={{ alignSelf: 'stretch' }} onPress={() => router.push('/family/edit')} />
        </Card>
      );
    }
    if (!focus) {
      const next = nextDose(meds, doses, now);
      const finished = list.length > 0;
      return (
        <Card back={tone.green.wash} style={{ padding: space.l, gap: space.m, alignItems: 'center' }}>
          <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: color.green, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" color={color.white} size={76} weight={3} />
          </View>
          <Txt s="title" w="bold" center heading c={tone.green.ink}>{finished ? t.allDone : t.noneToday}</Txt>
          {next && <Txt center>{t.pair(t.nextTitle, `${relativeDate(t, next.date, now)} ${next.time}`)}</Txt>}
        </Card>
      );
    }

    const { dose, state, waiting } = focus;
    const title =
      state === 'due' ? (waiting > 1 ? t.dueNowMany(waiting) : t.dueNow)
      : state === 'snoozed' ? t.snoozedTitle
      : state === 'unconfirmed' ? t.lateQuestion
      : t.nextTitle;
    const sub =
      state === 'snoozed' ? t.snoozedUntil(clock(dose.snoozedUntil!))
      : state === 'unconfirmed' ? t.lateHint(dose.time)
      : dose.time;
    const late = state === 'unconfirmed';
    const edge = late ? color.orange : color.blue;
    const next = state === 'upcoming' ? null : nextDose(meds, doses, now, dose.id);
    return (
      <>
        <Card style={{ padding: 0, gap: 0, overflow: 'hidden', borderWidth: 3, borderColor: edge }}>
          <Row gap={space.s} style={{ backgroundColor: edge, paddingHorizontal: space.m, paddingVertical: space.s }}>
            <Icon name={late ? 'question' : state === 'upcoming' ? 'clock' : 'bell'} color={color.white} size={32} />
            <View style={{ flex: 1 }}>
              <Txt s="lead" w="bold" c={color.white} heading>{title}</Txt>
              <Txt c={color.white} w="semi">{sub}</Txt>
            </View>
          </Row>
          <View style={{ padding: space.m, gap: space.m }}>
            <MedFace dose={dose} />
            {state === 'upcoming' ? (
              <Txt c={color.soft}>{t.notYet}</Txt>
            ) : late ? (
              <>
                <Btn big label={t.yesTook} icon="check" t="green" onPress={press(() => take(dose.id))} />
                <Btn label={t.noTook} kind="line" onPress={press(() => skip(dose.id))} />
                <Note icon="warning" t="orange">{t.unsure}</Note>
              </>
            ) : (
              <>
                <Btn big label={t.took} icon="check" t="green" onPress={press(() => take(dose.id))} />
                {state === 'due' && <Btn label={t.later} icon="later" kind="line" onPress={press(() => later([dose.id]))} />}
              </>
            )}
          </View>
        </Card>
        {next && !(waiting > 1) && (
          <Txt c={color.soft} center>{t.pair(t.thenNext, joinFacts([medLabel(next), next.date !== today && relativeDate(t, next.date, now), next.time], rtl))}</Txt>
        )}
      </>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.ground }}>
      <Sky />
      {list.length > 0 && (
        <View style={{ backgroundColor: color.paper, paddingHorizontal: space.m, paddingVertical: space.s }}><DayProgress doses={list} /></View>
      )}
      <ScrollView contentContainerStyle={{ padding: space.m, gap: space.m, paddingBottom: space.xl }}>
        {demo && (
          <View style={{ borderRadius: radius.m, borderWidth: 2.5, borderColor: color.orange, borderStyle: 'dashed', padding: space.s, gap: space.xs }}>
            <Txt s="note" w="semi" c={tone.orange.ink} center>{t.demoBanner}</Txt>
          </View>
        )}
        {main()}
        <RemindersOff />
        {list.length > 0 && (
          <Section title={t.myDay}>
            {list.map((d) => <DoseRow key={d.id} dose={d} onPress={() => router.push({ pathname: '/dose/[id]', params: { id: d.id } })} />)}
          </Section>
        )}
        {demo && <Btn label={t.demoClear} kind="line" icon="trash" onPress={async () => { await repo.clearDemo(); await changed(); }} />}
      </ScrollView>
    </View>
  );
}
