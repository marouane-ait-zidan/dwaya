import { useCallback, useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { useRouter } from 'expo-router';
import { appVersion, openAppSettings, openBatterySettings } from '../../src/services/phone';
import { deleteAllPhotos } from '../../src/services/photos';
import { hasPin, removePin, setPin } from '../../src/services/pin';
import { askExactAlarms, askPermission, cancelAllReminders, reminderHealth, sendTest, type ReminderHealth } from '../../src/services/reminders';
import { useApp } from '../../src/state/AppContext';
import { Btn, Card, Choice, Confirm, Field, Note, Page, Section, Toggle, Txt, type Ask } from '../../src/ui/kit';
import { PinPad } from '../../src/ui/PinPad';
import { color, space } from '../../src/ui/theme';

function Health() {
  const { t, settings, changed } = useApp();
  const [h, setH] = useState<ReminderHealth | null>(null);
  const [sent, setSent] = useState(false);
  const check = useCallback(() => { reminderHealth().then(setH).catch(() => {}); }, []);
  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => sub.remove();
  }, [check]);
  if (!h) return null;
  if (!h.supported) return <Note icon="warning" t="orange">{t.healthWeb}</Note>;
  return (
    <Card style={{ gap: space.m }}>
      {!h.allowed ? (
        <>
          <Note icon="warning" t="orange">{t.healthBlocked}</Note>
          <Btn label={t.fixIt} t="orange" onPress={async () => { if (h.canAsk) { await askPermission(); await changed(); check(); } else openAppSettings(); }} />
        </>
      ) : !h.exact ? (
        <>
          <Note icon="warning" t="orange">{t.healthExact}</Note>
          <Btn label={t.fixIt} t="orange" onPress={async () => { await askExactAlarms(); await changed(); check(); }} />
        </>
      ) : <Note icon="check" t="green">{t.healthOk}</Note>}
      {h.allowed && (
        <>
          <Txt s="note" c={color.soft}>{t.testAlertHint}</Txt>
          <Btn label={sent ? t.testSent : t.testAlert} icon="bell" t="blue" disabled={sent} onPress={async () => { await sendTest(settings.lang, settings.alertMode); setSent(true); setTimeout(() => setSent(false), 11_000); }} />
        </>
      )}
      {h.vendorBattery && (
        <>
          <Txt s="note" c={color.soft}>{t.healthBattery}</Txt>
          <Btn label={t.batterySettings} kind="line" onPress={openBatterySettings} />
          <Btn label={t.openSettings} kind="line" onPress={openAppSettings} />
        </>
      )}
    </Card>
  );
}

export default function SettingsPage() {
  const { t, settings, save, repo, changed } = useApp();
  const router = useRouter();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [name, setName] = useState(settings.name);
  const [pinOn, setPinOn] = useState(false);
  const [pinStep, setPinStep] = useState<null | { first?: string; message?: string }>(null);
  useEffect(() => { hasPin().then(setPinOn).catch(() => {}); }, []);

  if (pinStep) {
    return (
      <Page title={t.pin} onBack={() => setPinStep(null)}>
        <PinPad key={pinStep.first ?? 'new'} title={pinStep.first ? t.pinAgain : t.pinNew} message={pinStep.message} onDone={async (pin) => {
          if (!pinStep.first) return setPinStep({ first: pin });
          if (pinStep.first !== pin) return setPinStep({ message: t.pinDifferent });
          await setPin(pin);
          setPinOn(true);
          setPinStep(null);
        }} />
      </Page>
    );
  }

  const erase = async () => {
    await cancelAllReminders();
    await repo.eraseAll();
    deleteAllPhotos();
    await removePin();
    await changed();
    router.dismissAll();
    router.replace('/welcome');
  };

  return (
    <Page title={t.settingsTitle}>
      <Section title={t.health}><Health /></Section>
      <Section title={t.alertMode}>
        <Choice label={t.both} on={settings.alertMode === 'both'} onPress={() => save({ alertMode: 'both' })} />
        <Choice label={t.soundOnly} on={settings.alertMode === 'sound'} onPress={() => save({ alertMode: 'sound' })} />
        <Choice label={t.vibrateOnly} on={settings.alertMode === 'vibrate'} onPress={() => save({ alertMode: 'vibrate' })} />
      </Section>
      <Section title={t.snoozeLen}>
        {[10, 20, 30].map((n) => <Choice key={n} label={t.minutes(n)} on={settings.snoozeMin === n} onPress={() => save({ snoozeMin: n })} />)}
      </Section>
      <Section title={t.alertDelay}>
        {[30, 60, 120].map((n) => <Choice key={n} label={t.minutes(n)} on={settings.alertDelay === n} onPress={() => save({ alertDelay: n })} />)}
      </Section>
      <Card style={{ gap: space.l }}>
        <Toggle label={t.familyAlerts} hint={t.familyAlertsHint} on={settings.familyAlerts} onPress={() => save({ familyAlerts: !settings.familyAlerts })} />
        <Toggle label={t.hideNames} on={settings.hideNames} onPress={() => save({ hideNames: !settings.hideNames })} />
      </Card>
      <Section title={t.patientName}>
        <Field label={t.nameHint} value={name} onChangeText={setName} maxLength={30} />
        {name.trim() !== settings.name && <Btn label={t.save} icon="check" t="green" onPress={() => save({ name: name.trim() })} />}
      </Section>
      <Section title={t.pin}>
        <Txt s="note" c={color.soft}>{t.pinHint}</Txt>
        <Btn label={pinOn ? t.pinOff : t.pinOn} icon="lock" kind="line" onPress={async () => { if (pinOn) { await removePin(); setPinOn(false); } else setPinStep({}); }} />
      </Section>
      <View style={{ paddingTop: space.l, gap: space.s }}>
        <Btn label={t.erase} icon="trash" kind="line" t="red" onPress={() => setAsk({ title: t.erase, body: t.eraseAsk, yes: t.erase, danger: true, onYes: erase })} />
        <Txt s="note" c={color.soft} center>{`${t.appName} ${appVersion}`}</Txt>
      </View>
      <Confirm ask={ask} close={() => setAsk(null)} />
    </Page>
  );
}
