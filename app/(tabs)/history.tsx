import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { daySummary, doseState, sortDoses, type DaySummary } from '../../src/core/doses';
import { reportHtml } from '../../src/core/report';
import { addDays, dateKey, instant, weekday, weekStart } from '../../src/core/time';
import type { Dose } from '../../src/core/types';
import { longDate, relativeDate, shortDate } from '../../src/i18n';
import { shareReport } from '../../src/services/report';
import { useApp } from '../../src/state/AppContext';
import { DoseRow } from '../../src/ui/dose';
import { Icon, type IconName } from '../../src/ui/Icon';
import { Btn, Card, Note, Row, Section, Txt, useDir } from '../../src/ui/kit';
import { color, radius, space, tone, type Tone } from '../../src/ui/theme';

const mark: Record<DaySummary, { icon: IconName; t: Tone } | null> = {
  none: null,
  done: { icon: 'check', t: 'green' },
  open: { icon: 'clock', t: 'blue' },
  attention: { icon: 'question', t: 'orange' },
};

export default function History() {
  const { t, repo, version, now, settings, contacts } = useApp();
  const { rtl } = useDir();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const today = dateKey(now);
  const [start, setStart] = useState(() => weekStart(today));
  const [day, setDay] = useState(today);
  const [doses, setDoses] = useState<Dose[]>([]);
  const [first, setFirst] = useState(today);
  const [failed, setFailed] = useState(false);
  const end = addDays(start, 6);

  useEffect(() => {
    let live = true;
    Promise.all([repo.doses(start, end), repo.firstDay()]).then(([list, f]) => {
      if (live) { setDoses(list); setFirst(f ?? today); }
    });
    return () => { live = false; };
  }, [repo, start, end, version, today]);

  const move = (n: number) => {
    const s = addDays(start, n * 7);
    setStart(s);
    setDay(today >= s && today <= addDays(s, 6) ? today : addDays(s, 6));
  };

  const dayDoses = sortDoses(doses.filter((d) => d.date === day));
  // Count only doses whose time has come. Tonight's dose is not a gap.
  const past = doses.filter((d) => d.status !== 'pending' || instant(d.date, d.time) <= now);
  const done = past.filter((d) => d.status === 'taken').length;
  const open = past.some((d) => doseState(d, now, settings.alertDelay) === 'unconfirmed');

  const report = async (days: number) => {
    setFailed(false);
    try {
      const from = addDays(today, 1 - days);
      const list = await repo.doses(from, today);
      const ids = [...new Set(list.map((d) => d.medId))];
      const meds = (await Promise.all(ids.map((id) => repo.med(id)))).filter((m) => m !== null);
      const html = reportHtml({ name: settings.name, note: settings.healthNote, contacts, meds, doses: list, from, to: today, now, alertDelay: settings.alertDelay });
      await shareReport(html, today);
    } catch (e) {
      console.warn(e);
      setFailed(true);
    }
  };

  const arrow = (dir: -1 | 1, label: string, off: boolean) => (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} onPress={() => move(dir)}
      style={{ width: 60, height: 60, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center', backgroundColor: tone.blue.wash, opacity: off ? 0.3 : 1 }}
    >
      <Icon name={(dir === -1) !== rtl ? 'back' : 'forward'} color={tone.blue.ink} size={30} weight={3} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.ground }}>
      <View style={{ backgroundColor: color.paper, paddingTop: inset.top + space.s, paddingHorizontal: space.m, paddingBottom: space.s }}>
        <Txt s="title" w="bold" heading>{t.historyTitle}</Txt>
      </View>
      <ScrollView contentContainerStyle={{ padding: space.m, gap: space.m, paddingBottom: space.xl }}>
        <Card style={{ gap: space.m, paddingHorizontal: 6 }}>
          <Row gap={space.s}>
            {arrow(-1, t.prevWeek, start <= first)}
            <Txt w="semi" center style={{ flex: 1 }}>{t.weekOf(shortDate(t, start), shortDate(t, end))}</Txt>
            {arrow(1, t.nextWeek, end >= today)}
          </Row>
          <Row gap={3}>
            {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => {
              const sum = d > today ? 'none' : daySummary(doses.filter((x) => x.date === d), now, settings.alertDelay);
              const m = mark[sum];
              const on = d === day;
              const word = sum === 'done' ? t.state.taken : sum === 'attention' ? t.state.unconfirmed : '';
              return (
                <Pressable
                  key={d} accessibilityRole="button" accessibilityLabel={`${longDate(t, d)} ${word}`} accessibilityState={{ selected: on, disabled: d > today }}
                  disabled={d > today} onPress={() => setDay(d)}
                  style={{ flex: 1, minHeight: 104, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 2.5, borderColor: on ? color.ink : 'transparent', backgroundColor: on ? color.paper : color.ground, opacity: d > today ? 0.45 : 1 }}
                >
                  <Txt center lines={1} style={{ fontSize: 13.5, lineHeight: 22 }}>{t.daysShort[weekday(d)]}</Txt>
                  <Txt center w="bold">{String(Number(d.slice(8)))}</Txt>
                  <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: m ? tone[m.t].fill : 'transparent' }}>
                    {m && <Icon name={m.icon} color={color.white} size={20} weight={3.4} />}
                  </View>
                </Pressable>
              );
            })}
          </Row>
          {past.length > 0 && <Txt w="semi" center>{t.weekSummary(done, past.length)}</Txt>}
        </Card>

        <Section title={relativeDate(t, day, now)}>
          {dayDoses.length
            ? dayDoses.map((d) => <DoseRow key={d.id} dose={d} onPress={() => router.push({ pathname: '/dose/[id]', params: { id: d.id } })} />)
            : <Txt c={color.soft}>{t.noneThatDay}</Txt>}
        </Section>
        {open && <Note icon="question" t="orange">{t.notConfirmedMeaning}</Note>}

        <Section title={t.exportReport}>
          <Txt s="note" c={color.soft}>{t.exportHint}</Txt>
          <Btn label={t.exportDays(7)} icon="doc" kind="line" onPress={() => report(7)} />
          <Btn label={t.exportDays(30)} icon="doc" kind="line" onPress={() => report(30)} />
          {failed && <Note icon="warning" t="orange">{t.exportFailed}</Note>}
        </Section>
      </ScrollView>
    </View>
  );
}
