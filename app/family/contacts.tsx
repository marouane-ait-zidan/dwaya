import { useState } from 'react';
import { View } from 'react-native';
import type { Contact, ContactKind } from '../../src/core/types';
import { useApp } from '../../src/state/AppContext';
import { Btn, Choice, Confirm, Field, LinkRow, Page, Section, Txt, type Ask } from '../../src/ui/kit';
import { color, space } from '../../src/ui/theme';

type Draft = { id?: string; kind: ContactKind; name: string; phone: string };

export default function Contacts() {
  const { t, repo, contacts, changed, settings, save } = useApp();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [note, setNote] = useState(settings.healthNote);
  const [ask, setAsk] = useState<Ask | null>(null);

  if (draft) {
    const valid = draft.phone.replace(/\D/g, '').length >= 2;
    const done = async (job: Promise<void>) => { await job; await changed(); setDraft(null); };
    return (
      <Page
        title={draft.id ? t.edit : t.addContact}
        onBack={() => setDraft(null)}
        footer={<Btn label={t.save} icon="check" t="green" disabled={!valid} onPress={() => done(repo.saveContact({ ...draft, name: draft.name.trim(), phone: draft.phone.trim() }))} />}
      >
        <Section title={t.contactKind}>
          {(['family', 'doctor', 'pharmacy'] as const).map((k) => <Choice key={k} label={t.kinds[k]} on={draft.kind === k} onPress={() => setDraft({ ...draft, kind: k })} />)}
        </Section>
        <Field label={t.contactName} value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} maxLength={40} />
        <Field label={t.contactPhone} value={draft.phone} onChangeText={(phone) => setDraft({ ...draft, phone })} keyboardType="phone-pad" maxLength={20} />
        {draft.id && (
          <Btn label={t.delete} icon="trash" kind="line" t="red" onPress={() => setAsk({ title: t.contactDelete, yes: t.delete, danger: true, onYes: () => { done(repo.deleteContact(draft.id!)); } })} />
        )}
        <Confirm ask={ask} close={() => setAsk(null)} />
      </Page>
    );
  }
  return (
    <Page title={t.contactsTitle}>
      <View style={{ gap: space.s }}>
        {contacts.map((c: Contact) => (
          <LinkRow key={c.id} icon={c.kind === 'family' ? 'family' : c.kind === 'doctor' ? 'heart' : 'plus'} t={c.kind === 'family' ? 'blue' : 'green'} title={c.name || t.kinds[c.kind]} hint={`${t.kinds[c.kind]} · \u2066${c.phone}\u2069`} onPress={() => setDraft({ ...c })} />
        ))}
        {!contacts.length && <Txt c={color.soft}>{t.noContacts}</Txt>}
        <Btn label={t.addContact} icon="plus" t="blue" onPress={() => setDraft({ kind: contacts.some((c) => c.kind === 'family') ? 'doctor' : 'family', name: '', phone: '' })} />
      </View>
      <Section title={t.healthNote}>
        <Field label={t.patientNote} value={note} onChangeText={setNote} multiline maxLength={400} style={{ minHeight: 120, textAlignVertical: 'top' }} />
        {note !== settings.healthNote && <Btn label={t.save} icon="check" t="green" onPress={() => save({ healthNote: note.trim() }).then(() => setNote(note.trim()))} />}
      </Section>
    </Page>
  );
}
