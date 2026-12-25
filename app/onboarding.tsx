import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { demoMeds } from '../src/core/demo';
import { askPermission, reminderHealth } from '../src/services/reminders';
import { useApp } from '../src/state/AppContext';
import { Icon, type IconName } from '../src/ui/Icon';
import { Btn, Field, Note, Page, Txt } from '../src/ui/kit';
import { space, tone, type Tone } from '../src/ui/theme';

function Picture({ icon, t }: { icon: IconName; t: Tone }) {
  return (
    <View style={{ alignSelf: 'center', width: 140, height: 140, borderRadius: 70, backgroundColor: tone[t].wash, alignItems: 'center', justifyContent: 'center', marginVertical: space.s }}>
      <Icon name={icon} size={80} color={tone[t].ink} />
    </View>
  );
}

/** Four short screens, one idea each. */
export default function Onboarding() {
  const { t, repo, save, changed, settings } = useApp();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(settings.name);
  const [denied, setDenied] = useState(false);
  const [canNotify, setCanNotify] = useState(true);

  useEffect(() => { reminderHealth().then((h) => setCanNotify(h.supported && !h.allowed)).catch(() => {}); }, []);

  const steps = canNotify ? ['welcome', 'privacy', 'notify', 'name', 'ready'] : ['welcome', 'privacy', 'name', 'ready'];
  const at = steps[step];
  const next = () => setStep((s) => s + 1);
  const finish = async (then: 'add' | 'home') => {
    await save({ onboarded: true, name: name.trim() });
    router.replace('/today');
    if (then === 'add') router.push('/family/edit');
  };

  const page = (o: { icon: IconName; tone: Tone; title: string; body: string; extra?: React.ReactNode; footer: React.ReactNode }) => (
    <Page key={at} title={t.appName} onBack={() => (step ? setStep(step - 1) : router.replace('/welcome'))} footer={o.footer}>
      <Picture icon={o.icon} t={o.tone} />
      <Txt s="title" w="bold" center heading>{o.title}</Txt>
      <Txt s="lead" center>{o.body}</Txt>
      {o.extra}
    </Page>
  );

  if (at === 'welcome') return page({ icon: 'bell', tone: 'blue', title: t.welcomeTitle, body: t.welcomeBody, footer: <Btn big label={t.start} t="blue" onPress={next} /> });
  if (at === 'privacy') {
    return page({
      icon: 'lock', tone: 'green', title: t.privacyTitle, body: t.privacyBody,
      extra: <Note icon="heart" t="orange">{t.medical}</Note>,
      footer: <Btn big label={t.understood} t="blue" onPress={next} />,
    });
  }
  if (at === 'notify') {
    return page({
      icon: 'bell', tone: 'orange', title: t.notifTitle, body: t.notifBody,
      extra: denied ? <Note icon="warning" t="orange">{t.notifDenied}</Note> : null,
      footer: denied
        ? <Btn big label={t.next} t="blue" onPress={next} />
        : (
          <>
            <Btn big label={t.notifAllow} t="blue" onPress={async () => ((await askPermission()) ? next() : setDenied(true))} />
            <Btn label={t.skipStep} kind="line" onPress={next} />
          </>
        ),
    });
  }
  if (at === 'name') {
    return page({
      icon: 'heart', tone: 'red', title: t.nameTitle, body: '',
      extra: <Field label={t.nameHint} value={name} onChangeText={setName} maxLength={30} autoComplete="given-name" />,
      footer: <Btn big label={t.next} t="blue" onPress={next} />,
    });
  }
  return page({
    icon: 'plus', tone: 'green', title: t.readyTitle, body: t.readyBody,
    footer: (
      <>
        <Btn big label={t.addFirst} icon="plus" t="blue" onPress={() => finish('add')} />
        <Btn label={t.tryDemo} kind="line" onPress={async () => { await repo.loadDemo(demoMeds(t, Date.now()), 14, Date.now()); await changed(); await finish('home'); }} />
      </>
    ),
  });
}
