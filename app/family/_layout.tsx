import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { checkPin, hasPin, phoneOwnerConfirmed, removePin } from '../../src/services/pin';
import { useApp } from '../../src/state/AppContext';
import { Btn, Confirm, Page, type Ask } from '../../src/ui/kit';
import { PinPad } from '../../src/ui/PinPad';
import { color } from '../../src/ui/theme';

/** Asks for the family code, when one is set, before any caregiver screen. */
export default function FamilyLayout() {
  const { t } = useApp();
  const [locked, setLocked] = useState<boolean | null>(null);
  const [message, setMessage] = useState('');
  const [tries, setTries] = useState(0);
  const [ask, setAsk] = useState<Ask | null>(null);
  const blocked = tries >= 5;

  useEffect(() => { hasPin().then(setLocked).catch(() => setLocked(false)); }, []);
  useEffect(() => {
    if (!blocked) return;
    setMessage(t.pinWait);
    const id = setTimeout(() => { setTries(0); setMessage(''); }, 30_000);
    return () => clearTimeout(id);
  }, [blocked, t]);

  if (locked === null) return null;
  if (locked) {
    return (
      <Page title={t.familyTitle} footer={
        <Btn label={t.pinForgot} kind="line" onPress={() => setAsk({
          title: t.pinForgot, body: t.pinForgotAsk, yes: t.pinOff,
          onYes: async () => { if (await phoneOwnerConfirmed(t.pinForgotAsk)) { await removePin(); setLocked(false); } },
        })} />
      }>
        <PinPad title={t.pinEnter} message={message} disabled={blocked} onDone={async (pin) => {
          if (await checkPin(pin)) setLocked(false);
          else { setTries((n) => n + 1); setMessage(t.pinWrong); }
        }} />
        <Confirm ask={ask} close={() => setAsk(null)} />
      </Page>
    );
  }
  return <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: color.ground } }} />;
}
