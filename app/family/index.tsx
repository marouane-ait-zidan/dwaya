import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { doseState, sortDoses } from '../../src/core/doses';
import { dateKey } from '../../src/core/time';
import { joinFacts, label, medLabel, plain } from '../../src/i18n';
import { useApp } from '../../src/state/AppContext';
import { ContactCard } from '../../src/ui/ContactCard';
import { DayProgress, DoseRow } from '../../src/ui/dose';
import { Btn, Card, LinkRow, Note, Page, Section, Txt } from '../../src/ui/kit';
import { MedArt } from '../../src/ui/MedArt';
import { color, space, tone } from '../../src/ui/theme';

export default function FamilyHome() {
  const { t, rtl, now, doses, meds, contacts, settings } = useApp();
  const router = useRouter();
  const today = dateKey(now);
  const list = sortDoses(doses.filter((d) => d.date === today));
  // Yesterday evening still matters to a relative who looks in the morning.
  const check = sortDoses(doses).filter((d) => doseState(d, now, settings.alertDelay) === 'unconfirmed');
  const family = contacts.filter((c) => c.kind === 'family');
  const text = plain(t.smsText(settings.name, check.map((d) => `${medLabel(d)} (${d.time})`).join(rtl ? '، ' : ', ')));

  return (
    <Page title={t.familyTitle}>
      {list.length > 0 && (
        <Section title={t.todayStatus}>
          <Card><DayProgress doses={list} /></Card>
        </Section>
      )}
      {check.length > 0 && (
        <Section title={t.needsCheck}>
          <Txt c={tone.orange.ink}>{t.needsCheckHint}</Txt>
          {check.map((d) => <DoseRow key={d.id} dose={d} onPress={() => router.push({ pathname: '/dose/[id]', params: { id: d.id } })} />)}
          {family.length > 0 && <Txt w="semi">{t.tellFamily}</Txt>}
          {family.map((c) => <ContactCard key={c.id} contact={c} message={text} />)}
        </Section>
      )}
      <Section title={t.medicines}>
        {meds.map((m) => (
          <LinkRow
            key={m.id}
            title={label(m.name, m.strength)}
            hint={joinFacts([m.isDemo && t.demo, t.qty(m.form, m.qty), m.times.map((x) => x.time).join(' · ')], rtl)}
            left={<MedArt form={m.form} color={m.color} photo={m.photo} size={68} />}
            onPress={() => router.push({ pathname: '/family/med/[id]', params: { id: m.id } })}
          />
        ))}
        {!meds.length && <Txt c={color.soft}>{t.emptyTitle}</Txt>}
        <Btn label={t.addFirst} icon="plus" t="blue" style={{ minHeight: 76 }} onPress={() => router.push('/family/edit')} />
      </Section>
      <View style={{ gap: space.s }}>
        <LinkRow icon="calendar" t="blue" title={t.schedule} onPress={() => router.push('/family/schedule')} />
        <LinkRow icon="doc" t="green" title={t.historyLink} onPress={() => router.navigate('/history')} />
        <LinkRow icon="phone" t="red" title={t.contactsTitle} onPress={() => router.push('/family/contacts')} />
        <LinkRow icon="gear" title={t.settingsTitle} onPress={() => router.push('/family/settings')} />
      </View>
      <Note icon="heart" t="plain">{t.medical}</Note>
    </Page>
  );
}
