import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Lang } from '../../src/core/types';
import { dictionaries } from '../../src/i18n';
import { callNumber } from '../../src/services/phone';
import { useApp } from '../../src/state/AppContext';
import { ContactCard } from '../../src/ui/ContactCard';
import { Btn, Card, Choice, LinkRow, Note, Section, Txt } from '../../src/ui/kit';
import { color, space } from '../../src/ui/theme';

/** SAMU 141 and Protection Civile 15, Morocco. */
const EMERGENCY = [{ key: 'samu', phone: '141' }, { key: 'civil', phone: '15' }] as const;

export default function Help() {
  const { t, contacts, settings, save } = useApp();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: color.ground }}>
      <View style={{ backgroundColor: color.paper, paddingTop: inset.top + space.s, paddingHorizontal: space.m, paddingBottom: space.s }}>
        <Txt s="title" w="bold" heading>{t.helpTitle}</Txt>
      </View>
      <ScrollView contentContainerStyle={{ padding: space.m, gap: space.l, paddingBottom: space.xl }}>
        <View style={{ gap: space.m }}>
          {contacts.map((c) => <ContactCard key={c.id} contact={c} />)}
          {!contacts.length && (
            <Card>
              <Txt>{t.noContacts}</Txt>
              <Btn label={t.addContact} icon="plus" t="blue" onPress={() => router.push('/family/contacts')} />
            </Card>
          )}
        </View>
        <Section title={t.emergency}>
          <Txt s="note" c={color.soft}>{t.emergencyHint}</Txt>
          {EMERGENCY.map((e) => (
            <Btn key={e.key} label={t.pair(t[e.key], e.phone)} icon="phone" t="red" style={{ minHeight: 80 }} onPress={async () => setFailed(!(await callNumber(e.phone)))} />
          ))}
          {failed && <Note icon="warning" t="orange">{t.callFailed}</Note>}
        </Section>
        {!!settings.healthNote && (
          <Section title={t.healthNote}><Card><Txt>{settings.healthNote}</Txt></Card></Section>
        )}
        <LinkRow icon="family" t="blue" title={t.familySpace} hint={t.familySpaceHint} onPress={() => router.push('/family')} />
        <Section title={t.language}>
          {(['ary', 'ar', 'fr'] as Lang[]).map((l) => (
            <Choice key={l} label={dictionaries[l].langName} on={settings.lang === l} onPress={() => save({ lang: l })} />
          ))}
        </Section>
        <Note icon="heart" t="plain">{t.medical}</Note>
      </ScrollView>
    </View>
  );
}
