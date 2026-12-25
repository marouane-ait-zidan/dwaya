import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../state/AppContext';
import { Txt } from './kit';
import { color, radius, space, tone } from './theme';

/** Large number keys. Digits keep the usual left-to-right order in every language. */
export function PinPad({ title, message, disabled, onDone }: {
  title: string; message?: string; disabled?: boolean; onDone: (pin: string) => void;
}) {
  const { t } = useApp();
  const [pin, setPin] = useState('');
  const press = (k: string) => {
    if (k === '⌫') return setPin((p) => p.slice(0, -1));
    const next = pin + k;
    if (next.length < 4) return setPin(next);
    setPin('');
    onDone(next);
  };
  const rows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['', '0', '⌫']];
  return (
    <View style={{ gap: space.m }}>
      <Txt s="lead" w="semi" center>{title}</Txt>
      <View accessible accessibilityLabel={`${pin.length} / 4`} style={{ flexDirection: 'row', justifyContent: 'center', gap: space.m }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 3, borderColor: color.ink, backgroundColor: i < pin.length ? color.ink : 'transparent' }} />
        ))}
      </View>
      <View accessibilityLiveRegion="polite" style={{ minHeight: 30 }}>{!!message && <Txt center w="semi" c={tone.orange.ink}>{message}</Txt>}</View>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: space.s, justifyContent: 'center' }}>
          {row.map((k, j) => k ? (
            <Pressable
              key={k} disabled={disabled} accessibilityRole="button" accessibilityLabel={k === '⌫' ? t.delete : k} onPress={() => press(k)}
              style={({ pressed }) => ({ flex: 1, maxWidth: 110, height: 76, borderRadius: radius.m, backgroundColor: pressed ? tone.blue.wash : color.paper, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 })}
            >
              <Txt s="title" w="bold" center>{k}</Txt>
            </Pressable>
          ) : <View key={j} style={{ flex: 1, maxWidth: 110 }} />)}
        </View>
      ))}
    </View>
  );
}
