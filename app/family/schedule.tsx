import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { isScheduledOn } from '../../src/core/doses';
import { addDays, dateKey, weekday } from '../../src/core/time';
import { label, longDate, relativeDate } from '../../src/i18n';
import { useApp } from '../../src/state/AppContext';
import { Card, Page, Row, Section, Txt } from '../../src/ui/kit';
import { MedArt } from '../../src/ui/MedArt';
import { TimeChip } from '../../src/ui/MedSummary';
import { color, radius, space } from '../../src/ui/theme';

/** The coming seven days, one at a time, grouped by hour like the compartments of a pill box. */
export default function Schedule() {
  const { t, now, meds } = useApp();
  const router = useRouter();
  const today = dateKey(now);
  const [day, setDay] = useState(today);
  const active = meds.filter((m) => isScheduledOn(m, day));
  const times = [...new Set(active.flatMap((m) => m.times.map((x) => x.time)))].sort();
  return (
    <Page title={t.schedule}>
      <Row gap={4}>
        {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((d) => {
          const on = d === day;
          return (
            <Pressable
              key={d} accessibilityRole="button" accessibilityLabel={longDate(t, d)} accessibilityState={{ selected: on }} onPress={() => setDay(d)}
              style={{ flex: 1, minHeight: 76, borderRadius: radius.s, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.blue : color.paper }}
            >
              <Txt center lines={1} c={on ? color.white : color.ink} style={{ fontSize: 15, lineHeight: 22 }}>{t.daysShort[weekday(d)]}</Txt>
              <Txt center w="bold" c={on ? color.white : color.ink}>{String(Number(d.slice(8)))}</Txt>
            </Pressable>
          );
        })}
      </Row>
      <Section title={relativeDate(t, day, now)}>
        {!times.length && <Txt c={color.soft}>{t.noneThatDay}</Txt>}
        {times.map((time) => (
          <Card key={time} style={{ gap: space.s }}>
            <Row><TimeChip time={time} /></Row>
            {active.filter((m) => m.times.some((x) => x.time === time)).map((m) => (
              <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={m.name} onPress={() => router.push({ pathname: '/family/med/[id]', params: { id: m.id } })}>
                <Row gap={space.s}>
                  <MedArt form={m.form} color={m.color} photo={m.photo} size={64} />
                  <View style={{ flex: 1 }}>
                    <Txt w="semi">{label(m.name, m.strength)}</Txt>
                    <Txt s="note" c={color.soft}>{t.qty(m.form, m.qty)}</Txt>
                  </View>
                </Row>
              </Pressable>
            ))}
          </Card>
        ))}
      </Section>
    </Page>
  );
}
