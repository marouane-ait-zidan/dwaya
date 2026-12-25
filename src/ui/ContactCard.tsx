import { useState } from 'react';
import type { Contact } from '../core/types';
import { callNumber, writeMessage } from '../services/phone';
import { useApp } from '../state/AppContext';
import { Btn, Card, Note, Row, Txt } from './kit';
import { color, space } from './theme';

export function ContactCard({ contact, message }: { contact: Contact; message?: string }) {
  const { t } = useApp();
  const [failed, setFailed] = useState(false);
  return (
    <Card style={{ gap: space.s }}>
      <Txt s="lead" w="bold">{contact.name || t.kinds[contact.kind]}</Txt>
      {!!contact.name && <Txt c={color.soft}>{t.kinds[contact.kind]}</Txt>}
      <Row gap={space.s}>
        <Btn label={t.call} icon="phone" t="green" style={{ flex: 1 }} onPress={async () => setFailed(!(await callNumber(contact.phone)))} />
        {message !== undefined && (
          <Btn label={t.message} icon="message" kind="line" style={{ flex: 1 }} onPress={async () => setFailed(!(await writeMessage(contact.phone, message)))} />
        )}
      </Row>
      {failed && <Note icon="warning" t="orange">{t.callFailed}</Note>}
    </Card>
  );
}
