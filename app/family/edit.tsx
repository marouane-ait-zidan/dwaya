import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { addDays, dateKey, shiftTime } from '../../src/core/time';
import type { Food, MedColor, MedDraft, MedForm } from '../../src/core/types';
import { relativeDate } from '../../src/i18n';
import { addPhoto, deletePhoto } from '../../src/services/photos';
import { useApp } from '../../src/state/AppContext';
import { Btn, Card, Choice, Confirm, Field, Note, Page, Row, Section, Stepper, Txt, type Ask } from '../../src/ui/kit';
import { MedArt, pillColor } from '../../src/ui/MedArt';
import { MedSummary } from '../../src/ui/MedSummary';
import { color, space } from '../../src/ui/theme';

const FORMS: MedForm[] = ['tablet', 'oval', 'capsule', 'syrup', 'drops', 'injection', 'inhaler', 'cream', 'sachet'];
const COLORS = Object.keys(pillColor) as MedColor[];
const FOODS: Food[] = ['any', 'before', 'with', 'after'];
const USUAL = ['08:00', '13:00', '20:00', '22:00', '10:00', '17:00'];
const STEPS = ['name', 'look', 'dose', 'times', 'days', 'review'] as const;

/** One question per screen. The same steps are used to add and to change a medicine. */
export default function EditMed() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, repo, now, changed } = useApp();
  const router = useRouter();
  const today = dateKey(now);
  const [step, setStep] = useState(0);
  const [m, setM] = useState<MedDraft | null>(id ? null : {
    name: '', strength: '', form: 'tablet', color: 'white', photo: null, qty: 1, food: 'any', note: '',
    days: 127, startDate: today, endDate: null, times: ['08:00'],
  });
  const [photoError, setPhotoError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);

  useEffect(() => {
    if (id) repo.med(id).then((x) => x && setM({ ...x, times: x.times.map((q) => q.time) }));
  }, [id, repo]);

  // The phone's back button goes to the previous question instead of losing everything.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 0) return false;
      setStep(step - 1);
      return true;
    });
    return () => sub.remove();
  }, [step]);

  if (!m) return <Page title={t.editTitle}>{null}</Page>;
  const set = (p: Partial<MedDraft>) => setM({ ...m, ...p });
  const at = STEPS[step];

  const photo = async (from: 'camera' | 'library') => {
    setPhotoError(false);
    try {
      const name = await addPhoto(from);
      if (name) set({ photo: name });
    } catch { setPhotoError(true); }
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const draft = { ...m, name: m.name.trim(), strength: m.strength.trim(), note: m.note.trim(), times: [...new Set(m.times)].sort() };
      const leave = async () => { await changed(); if (router.canGoBack()) router.back(); else router.replace('/today'); };
      if (id) {
        const old = await repo.med(id);
        const { startsTomorrow } = await repo.updateMed(id, draft, Date.now());
        if (old?.photo && old.photo !== draft.photo) deletePhoto(old.photo);
        if (startsTomorrow) return setAsk({ title: t.savedTitle, body: t.startsTomorrow, yes: t.ok, info: true, onYes: leave });
      } else {
        await repo.addMed(draft, Date.now());
      }
      await leave();
    } finally { setSaving(false); }
  };

  const setTime = (i: number, value: string) => set({ times: m.times.map((x, j) => (j === i ? value : x)) });
  const twice = new Set(m.times).size !== m.times.length;
  const ok = at === 'name' ? m.name.trim().length > 0 : at === 'days' ? m.days > 0 : at === 'times' ? m.times.length > 0 && !twice : true;
  const half = m.form === 'tablet' || m.form === 'oval' || m.form === 'syrup' || m.form === 'sachet';
  const unit = half ? 0.5 : 1;

  return (
    <Page
      key={at} // a new question always starts at the top
      title={id ? t.editTitle : t.addTitle}
      onBack={step ? () => setStep(step - 1) : undefined}
      footer={
        <>
          <View accessible accessibilityLabel={`${step + 1} / ${STEPS.length}`}>
            <Row gap={6}>{STEPS.map((s, i) => <View key={s} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i <= step ? color.blue : color.hair }} />)}</Row>
          </View>
          {at === 'review'
            ? <Btn big label={t.saveMed} icon="check" t="green" disabled={saving} onPress={save} />
            : <Btn big label={t.next} t="blue" disabled={!ok} onPress={() => setStep(step + 1)} />}
        </>
      }
    >
      {at === 'name' && (
        <>
          <Txt s="title" w="bold" heading>{t.stepName}</Txt>
          <Field label={t.namePh} value={m.name} onChangeText={(name) => set({ name })} maxLength={50} autoCorrect={false} />
          <Field label={t.strengthPh} value={m.strength} onChangeText={(strength) => set({ strength })} maxLength={30} autoCorrect={false} />
          {m.photo ? (
            <View style={{ alignItems: 'center', gap: space.s }}>
              <MedArt form={m.form} color={m.color} photo={m.photo} size={180} />
              <Btn label={t.photoRemove} icon="trash" kind="line" onPress={() => set({ photo: null })} />
            </View>
          ) : (
            <>
              <Btn label={t.photoAdd} icon="camera" kind="wash" t="blue" style={{ minHeight: 80 }} onPress={() => photo('camera')} />
              <Btn label={t.photoPick} icon="image" kind="wash" t="blue" onPress={() => photo('library')} />
            </>
          )}
          {photoError && <Note icon="warning" t="orange">{t.photoFailed}</Note>}
        </>
      )}

      {at === 'look' && (
        <>
          <Txt s="title" w="bold" heading>{t.stepLook}</Txt>
          <Row gap={space.s} wrap>
            {FORMS.map((f) => (
              <Choice key={f} label={t.forms[f]} on={m.form === f} onPress={() => set({ form: f, qty: Math.max(1, Math.round(m.qty)) })} style={{ width: '47.5%', alignItems: 'center', paddingHorizontal: 6 }}>
                <MedArt form={f} color={m.color} size={84} />
                <Txt center w={m.form === f ? 'semi' : 'regular'}>{t.forms[f]}</Txt>
              </Choice>
            ))}
          </Row>
          <Section title={t.stepColor}>
            <Row gap={space.s} wrap>
              {COLORS.map((c) => (
                <Choice key={c} label={t.colors[c]} on={m.color === c} onPress={() => set({ color: c })} style={{ width: '22.5%', alignItems: 'center', paddingHorizontal: 2 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: pillColor[c].base, borderWidth: 2.5, borderColor: pillColor[c].dark }} />
                  <Txt s="note" center lines={1}>{t.colors[c]}</Txt>
                </Choice>
              ))}
            </Row>
          </Section>
        </>
      )}

      {at === 'dose' && (
        <>
          <Txt s="title" w="bold" heading>{t.stepDose}</Txt>
          <Card>
            <Stepper label={t.howMuch} value={t.qty(m.form, m.qty)} canLess={m.qty > unit} canMore={m.qty < 60} onLess={() => set({ qty: m.qty - unit })} onMore={() => set({ qty: m.qty + unit })} />
          </Card>
          <Section title={t.stepFood}>
            {FOODS.map((f) => <Choice key={f} label={f === 'any' ? t.foodAny : t.food[f]} on={m.food === f} onPress={() => set({ food: f })} />)}
          </Section>
          <Field label={t.notePh} value={m.note} onChangeText={(note) => set({ note })} multiline maxLength={200} style={{ minHeight: 90, textAlignVertical: 'top' }} />
        </>
      )}

      {at === 'times' && (
        <>
          <Txt s="title" w="bold" heading>{t.stepTimes}</Txt>
          {m.times.map((time, i) => (
            <Card key={i} style={{ gap: space.m }}>
              <Txt s="hero" w="bold" center>{time}</Txt>
              <Stepper label={t.hour} value={t.hour} onLess={() => setTime(i, shiftTime(time, -60))} onMore={() => setTime(i, shiftTime(time, 60))} />
              <Stepper label={t.minute} value={t.minute} onLess={() => setTime(i, shiftTime(time, -5))} onMore={() => setTime(i, shiftTime(time, 5))} />
              {m.times.length > 1 && <Btn label={t.removeTime} icon="trash" kind="line" onPress={() => set({ times: m.times.filter((_, j) => j !== i) })} />}
            </Card>
          ))}
          {m.times.length < 6 && (
            <Btn label={t.addTime} icon="plus" kind="wash" t="blue" onPress={() => set({ times: [...m.times, USUAL.find((x) => !m.times.includes(x)) ?? '12:00'] })} />
          )}
        </>
      )}

      {at === 'days' && (
        <>
          <Txt s="title" w="bold" heading>{t.stepDays}</Txt>
          <Choice label={t.everyDay} on={m.days === 127} onPress={() => set({ days: 127 })} />
          <Choice label={t.someDays} on={m.days !== 127} onPress={() => m.days === 127 && set({ days: 0 })} />
          {m.days !== 127 && (
            <View style={{ gap: space.s, paddingHorizontal: space.m }}>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => <Choice key={d} many label={t.days[d]} on={(m.days & (1 << d)) !== 0} onPress={() => set({ days: m.days ^ (1 << d) })} />)}
            </View>
          )}
          <Section title={t.startsOn}>
            <Card>
              <Stepper label={t.startsOn} value={relativeDate(t, m.startDate, now)} canLess={m.startDate > today} onLess={() => set({ startDate: addDays(m.startDate, -1) })} onMore={() => set({ startDate: addDays(m.startDate, 1), endDate: m.endDate && addDays(m.endDate, 1) })} />
            </Card>
          </Section>
          <Section title={t.endsOn}>
            <Choice label={t.noEnd} on={!m.endDate} onPress={() => set({ endDate: null })} />
            {[7, 10, 30].map((n) => {
              const end = addDays(m.startDate, n - 1);
              return <Choice key={n} label={t.forDays(n)} on={m.endDate === end} onPress={() => set({ endDate: end })} />;
            })}
            {m.endDate && (
              <Card>
                <Stepper label={t.endsOn} value={relativeDate(t, m.endDate, now)} canLess={m.endDate > m.startDate && m.endDate > today} onLess={() => set({ endDate: addDays(m.endDate!, -1) })} onMore={() => set({ endDate: addDays(m.endDate!, 1) })} />
              </Card>
            )}
          </Section>
        </>
      )}

      {at === 'review' && (
        <>
          <Txt s="title" w="bold" heading>{t.stepReview}</Txt>
          <Note icon="doc" t="blue">{t.reviewHint}</Note>
          <MedSummary med={{ ...m, times: [...m.times].sort() }} />
        </>
      )}
      <Confirm ask={ask} close={() => setAsk(null)} />
    </Page>
  );
}
