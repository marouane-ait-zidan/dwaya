import { View } from 'react-native';
import type { MedDraft } from '../core/types';
import { isolate, shortDate, type Dict } from '../i18n';
import { useApp } from '../state/AppContext';
import { Icon, type IconName } from './Icon';
import { Card, Row, Txt } from './kit';
import { MedArt } from './MedArt';
import { color, space, tone } from './theme';

export function daysLabel(t: Dict, days: number, rtl: boolean): string {
  if (days === 127) return t.everyDay;
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => days & (1 << d)).map((d) => t.days[d]).join(rtl ? '، ' : ', ');
}

export function TimeChip({ time }: { time: string }) {
  return (
    <View style={{ backgroundColor: tone.blue.wash, borderRadius: 999, paddingHorizontal: space.m, paddingVertical: 6 }}>
      <Txt s="lead" w="bold" c={tone.blue.ink}>{time}</Txt>
    </View>
  );
}

/** Everything about one medicine, laid out so it can be compared with the prescription line by line. */
export function MedSummary({ med: m }: { med: MedDraft }) {
  const { t, rtl } = useApp();
  const line = (icon: IconName, text: string) => (
    <Row gap={space.s} style={{ alignItems: 'flex-start' }}>
      <View style={{ paddingTop: 1 }}><Icon name={icon} color={color.soft} size={26} /></View>
      <Txt w="semi" style={{ flex: 1 }}>{text}</Txt>
    </Row>
  );
  const range = [t.from(shortDate(t, m.startDate)), m.endDate ? t.until(shortDate(t, m.endDate)) : t.noEnd].join(rtl ? '، ' : ', ');
  return (
    <Card style={{ gap: space.m }}>
      <Row>
        <MedArt form={m.form} color={m.color} photo={m.photo} size={116} label={t.forms[m.form]} />
        <View style={{ flex: 1 }}>
          <Txt s="title" w="bold" heading>{m.name}</Txt>
          {!!m.strength && <Txt c={color.soft}>{isolate(m.strength)}</Txt>}
          <Txt s="lead" w="semi">{t.qty(m.form, m.qty)}</Txt>
        </View>
      </Row>
      <Row gap={8} wrap>{m.times.map((time) => <TimeChip key={time} time={time} />)}</Row>
      {line('calendar', daysLabel(t, m.days, rtl))}
      {line('clock', range)}
      {m.food !== 'any' && line('food', t.food[m.food])}
      {!!m.note && line('heart', m.note)}
    </Card>
  );
}
