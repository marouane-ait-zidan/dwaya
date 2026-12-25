import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { doseState } from '../../src/core/doses';
import { clock } from '../../src/core/time';
import type { Dose, Med } from '../../src/core/types';
import { isolate, joinFacts, relativeDate } from '../../src/i18n';
import { useApp } from '../../src/state/AppContext';
import { StateTag } from '../../src/ui/dose';
import { Icon, type IconName } from '../../src/ui/Icon';
import { Btn, Card, Confirm, Note, Page, Row, Txt, type Ask } from '../../src/ui/kit';
import { MedArt } from '../../src/ui/MedArt';
import { color, space } from '../../src/ui/theme';

function Fact({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <Row style={{ alignItems: 'flex-start' }}>
      <View style={{ paddingTop: 4 }}><Icon name={icon} color={color.soft} /></View>
      <View style={{ flex: 1 }}>
        <Txt s="note" c={color.soft}>{label}</Txt>
        <Txt w="semi">{value}</Txt>
      </View>
    </Row>
  );
}

export default function DoseDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, rtl, repo, version, now, settings, take, skip, later, undo } = useApp();
  const router = useRouter();
  const [dose, setDose] = useState<Dose | null>(null);
  const [med, setMed] = useState<Med | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const d = await repo.dose(id);
      const m = d && (await repo.med(d.medId));
      if (live) { setDose(d); setMed(m); }
    })();
    return () => { live = false; };
  }, [repo, id, version]);

  if (!dose) return <Page title={t.detailsTitle}>{null}</Page>;
  const state = doseState(dose, now, settings.alertDelay);
  const answered = state === 'taken' || state === 'skipped';
  // The answer covers the screen, so by the time it closes the person is back where they came from.
  const leave = (job: Promise<void>) => { job.then(() => (router.canGoBack() ? router.back() : router.replace('/today'))); };

  return (
    <Page
      title={t.detailsTitle}
      footer={
        answered ? (
          <Btn label={t.fix} icon="undo" kind="line" onPress={() => setAsk({ title: t.undoAsk, yes: t.undoYes, onYes: () => { undo(dose.id); } })} />
        ) : state === 'upcoming' ? (
          <Btn label={t.tookEarly} icon="check" kind="line" t="green" onPress={() => setAsk({ title: t.tookEarlyAsk(dose.time), yes: t.yesTook, onYes: () => leave(take(dose.id)) })} />
        ) : (
          <>
            <Btn big label={state === 'unconfirmed' ? t.yesTook : t.took} icon="check" t="green" onPress={() => leave(take(dose.id))} />
            {state === 'due' && <Btn label={t.later} icon="later" kind="line" onPress={() => leave(later([dose.id]))} />}
            {state === 'unconfirmed' && <Btn label={t.noTook} kind="line" onPress={() => leave(skip(dose.id))} />}
          </>
        )
      }
    >
      <View style={{ alignItems: 'center', gap: space.s }}>
        <MedArt form={dose.form} color={med?.color ?? 'white'} photo={med?.photo} size={200} label={t.forms[dose.form]} />
        <Txt s="hero" w="bold" center heading>{dose.medName}</Txt>
        {!!dose.strength && <Txt s="lead" c={color.soft} center>{isolate(dose.strength)}</Txt>}
        <StateTag state={state} />
        {state === 'taken' && <Txt center>{`${t.confirmedLate(clock(dose.confirmedAt!))}`}</Txt>}
        {state === 'snoozed' && <Txt center>{t.snoozedUntil(clock(dose.snoozedUntil!))}</Txt>}
      </View>
      <Card style={{ gap: space.m }}>
        <Fact icon="clock" label={t.plannedAt} value={joinFacts([relativeDate(t, dose.date, now), dose.time], rtl)} />
        <Fact icon="bell" label={t.howMuch} value={t.qty(dose.form, dose.qty)} />
        {!!med && med.food !== 'any' && <Fact icon="food" label={t.when} value={t.food[med.food]} />}
        {!!med?.note && <Fact icon="heart" label={t.notes} value={med.note} />}
      </Card>
      {state === 'unconfirmed' && <Note icon="warning" t="orange">{t.unsure}</Note>}
      <Confirm ask={ask} close={() => setAsk(null)} />
    </Page>
  );
}
