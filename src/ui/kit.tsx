import { useState, type ReactNode } from 'react';
import {
  I18nManager, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppContext';
import { Icon, type IconName } from './Icon';
import { color, font, radius, size, space, tone, touch, type Tone } from './theme';

const phoneIsRtl = I18nManager.isRTL === true; // undefined in a browser

/**
 * Text direction follows the language chosen in the app, not the phone's language.
 * The phone may already mirror the layout (Arabic phones), so we only mirror when the two differ.
 */
export function useDir() {
  const { rtl } = useApp();
  const mirror = rtl !== phoneIsRtl;
  return {
    rtl,
    row: (mirror ? 'row-reverse' : 'row') as 'row' | 'row-reverse',
    align: (mirror ? 'right' : 'left') as 'left' | 'right',
    writing: (rtl ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
  };
}

type Size = keyof typeof size;
type Weight = keyof typeof font;

export function Txt({ children, s = 'body', w = 'regular', c = color.ink, center, lines, style, heading }: {
  children: ReactNode; s?: Size; w?: Weight; c?: string; center?: boolean; lines?: number; style?: StyleProp<TextStyle>; heading?: boolean;
}) {
  const { align, writing } = useDir();
  return (
    <Text
      numberOfLines={lines}
      accessibilityRole={heading ? 'header' : undefined}
      // Text is already large; following the phone's setting further than this would push buttons off the screen.
      maxFontSizeMultiplier={1.35}
      style={[{
        fontFamily: font[w], fontSize: size[s], lineHeight: Math.round(size[s] * 1.42), color: c,
        textAlign: center ? 'center' : align, writingDirection: writing,
      }, style]}
    >
      {children}
    </Text>
  );
}

export function Row({ children, gap = space.m, style, wrap }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean }) {
  const { row } = useDir();
  return <View style={[{ flexDirection: row, alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export function Btn({ label, onPress, icon, kind = 'fill', t = 'plain', big, disabled, style }: {
  label: string; onPress: () => void; icon?: IconName; kind?: 'fill' | 'line' | 'wash'; t?: Tone; big?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const c = tone[t];
  const ink = kind === 'fill' ? color.white : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [{
        minHeight: big ? 92 : touch, borderRadius: big ? radius.l : radius.m, paddingHorizontal: space.m, paddingVertical: space.s,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: kind === 'fill' ? c.fill : kind === 'wash' ? c.wash : color.paper,
        borderWidth: kind === 'line' ? 2.5 : 0, borderColor: c.fill,
        opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
      }, style]}
    >
      <Row gap={space.s} style={{ justifyContent: 'center', maxWidth: '100%' }}>
        {icon && <View style={{ flexShrink: 0 }}><Icon name={icon} color={ink} size={big ? 38 : 28} weight={big ? 3 : 2.5} /></View>}
        <Txt s={big ? 'title' : 'body'} w={big ? 'bold' : 'semi'} c={ink} center style={{ flexShrink: 1 }}>{label}</Txt>
      </Row>
    </Pressable>
  );
}

export function Card({ children, style, back }: { children: ReactNode; style?: StyleProp<ViewStyle>; back?: string }) {
  return <View style={[{ backgroundColor: back ?? color.paper, borderRadius: radius.l, padding: space.m, gap: space.s }, style]}>{children}</View>;
}

/** Icon + words on a soft background. Used for warnings and explanations. */
export function Note({ icon, t, children }: { icon: IconName; t: Tone; children: ReactNode }) {
  return (
    <View style={{ backgroundColor: tone[t].wash, borderRadius: radius.m, padding: space.m }}>
      <Row gap={space.s} style={{ alignItems: 'flex-start' }}>
        <View style={{ paddingTop: 1 }}><Icon name={icon} color={tone[t].ink} size={26} /></View>
        <Txt s="note" c={tone[t].ink} style={{ flex: 1 }}>{children}</Txt>
      </Row>
    </View>
  );
}

/** A full-width row that opens something. */
export function LinkRow({ icon, title, hint, onPress, t = 'plain', left }: {
  icon?: IconName; title: string; hint?: string; onPress: () => void; t?: Tone; left?: ReactNode;
}) {
  const { rtl } = useDir();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ? `${title}. ${hint}` : title}
      onPress={onPress}
      style={({ pressed }) => ({ backgroundColor: color.paper, borderRadius: radius.m, padding: space.m, minHeight: 80, justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
    >
      <Row>
        {left ?? (icon && (
          <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: tone[t].wash, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} color={tone[t].ink} />
          </View>
        ))}
        <View style={{ flex: 1 }}>
          <Txt w="semi">{title}</Txt>
          {!!hint && <Txt s="note" c={color.soft}>{hint}</Txt>}
        </View>
        <Icon name={rtl ? 'back' : 'forward'} color={color.line} size={26} />
      </Row>
    </Pressable>
  );
}

/** Large radio option. */
export function Choice({ label, on, onPress, children, style, many }: {
  label: string; on: boolean; many?: boolean; onPress: () => void; children?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole={many ? 'checkbox' : 'radio'}
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[{
        minHeight: touch, borderRadius: radius.m, borderWidth: 3, borderColor: on ? color.blue : color.hair,
        backgroundColor: on ? tone.blue.wash : color.paper, padding: space.s, paddingHorizontal: space.m, justifyContent: 'center',
      }, style]}
    >
      {children ?? (
        <Row gap={space.s}>
          <View style={{ width: 28, height: 28, borderRadius: many ? 8 : 14, borderWidth: on ? 0 : 2.5, borderColor: color.line, backgroundColor: on ? color.blue : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {on && <Icon name="check" size={18} weight={4} color={color.white} />}
          </View>
          <Txt w={on ? 'semi' : 'regular'} style={{ flex: 1 }}>{label}</Txt>
        </Row>
      )}
    </Pressable>
  );
}

export function Toggle({ label, hint, on, onPress }: { label: string; hint?: string; on: boolean; onPress: () => void }) {
  const { t } = useApp();
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} onPress={onPress} style={{ minHeight: touch, justifyContent: 'center' }}>
      <Row>
        <View style={{ flex: 1 }}>
          <Txt w="semi">{label}</Txt>
          {!!hint && <Txt s="note" c={color.soft}>{hint}</Txt>}
        </View>
        <View style={{ minWidth: 72, minHeight: 48, borderRadius: 24, paddingHorizontal: space.s, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.green : color.paper, borderWidth: 2.5, borderColor: on ? color.green : color.line }}>
          <Txt w="bold" c={on ? color.white : color.ink} center>{on ? t.yes : t.no}</Txt>
        </View>
      </Row>
    </Pressable>
  );
}

/** Minus, value, plus. No keyboard and no wheel to aim at. */
export function Stepper({ value, onLess, onMore, label, canLess = true, canMore = true }: {
  value: string; onLess: () => void; onMore: () => void; label: string; canLess?: boolean; canMore?: boolean;
}) {
  const { t } = useApp();
  const btn = (name: 'minus' | 'plus', press: () => void, ok: boolean, a11y: string) => (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`${label}, ${a11y}`} disabled={!ok} onPress={press}
      style={({ pressed }) => ({ width: touch, height: touch, borderRadius: radius.m, backgroundColor: tone.blue.wash, alignItems: 'center', justifyContent: 'center', opacity: !ok ? 0.35 : pressed ? 0.7 : 1 })}
    >
      <Icon name={name} color={tone.blue.ink} size={34} weight={3} />
    </Pressable>
  );
  return (
    <Row gap={space.s}>
      {btn('minus', onLess, canLess, t.less)}
      <Txt s="lead" w="bold" center style={{ flex: 1 }}>{value}</Txt>
      {btn('plus', onMore, canMore, t.more)}
    </Row>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  const { align, writing } = useDir();
  const [on, setOn] = useState(false);
  // "850 mg" typed in the Arabic interface must not become "mg 850".
  const latin = /[A-Za-z]/.test(props.value ?? '') && !/[\u0600-\u06FF]/.test(props.value ?? '');
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder={label}
      placeholderTextColor={color.soft}
      maxFontSizeMultiplier={1.35}
      onFocus={() => setOn(true)}
      onBlur={() => setOn(false)}
      {...props}
      style={[{
        fontFamily: font.regular, fontSize: size.body, color: color.ink, minHeight: touch, borderRadius: radius.m, borderWidth: 2.5,
        borderColor: on ? color.blue : color.line, backgroundColor: color.paper, paddingHorizontal: space.m, paddingVertical: space.s,
        textAlign: align, writingDirection: latin ? 'ltr' : writing,
      }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null, style]}
    />
  );
}

/** Page with a back button, a title and scrolling content. `footer` stays visible at the bottom. */
export function Page({ title, children, footer, onBack, noBack }: {
  title: string; children: ReactNode; footer?: ReactNode; onBack?: () => void; noBack?: boolean;
}) {
  const { t } = useApp();
  const { rtl } = useDir();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.ground }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Row gap={space.s} style={{ paddingTop: inset.top + space.s, paddingBottom: space.s, paddingHorizontal: space.m, backgroundColor: color.paper }}>
        {!noBack && (
          <Pressable
            accessibilityRole="button" accessibilityLabel={t.back}
            onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/today')))}
            style={({ pressed }) => ({ minHeight: 56, paddingHorizontal: space.s, borderRadius: radius.m, backgroundColor: tone.plain.wash, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
          >
            <Row gap={2}><Icon name={rtl ? 'forward' : 'back'} color={color.ink} size={26} weight={3} /><Txt s="note" w="semi">{t.back}</Txt></Row>
          </Pressable>
        )}
        <Txt s="lead" w="bold" heading style={{ flex: 1 }}>{title}</Txt>
      </Row>
      <ScrollView contentContainerStyle={{ padding: space.m, gap: space.m, paddingBottom: footer ? space.m : inset.bottom + space.xl }} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer && (
        <View style={{ padding: space.m, paddingBottom: inset.bottom + space.m, gap: space.s, backgroundColor: color.paper, borderTopWidth: 1, borderColor: color.hair }}>{footer}</View>
      )}
    </KeyboardAvoidingView>
  );
}

export interface Ask { title: string; body?: string; yes: string; danger?: boolean; /** Information only: closing it any way continues. */ info?: boolean; onYes: () => void }

/** One question, two large answers. The safe answer is always there. */
export function Confirm({ ask, close }: { ask: Ask | null; close: () => void }) {
  const { t } = useApp();
  const inset = useSafeAreaInsets();
  if (!ask) return null;
  const go = () => { close(); ask.onYes(); };
  const no = ask.info ? go : close;
  return (
    <Modal transparent visible animationType="none" onRequestClose={no} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel={t.cancel} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(16,36,59,0.62)' }]} onPress={no} />
        <View style={{ backgroundColor: color.paper, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, padding: space.l, paddingBottom: inset.bottom + space.l, gap: space.m }}>
          <Txt s="title" w="bold" center heading>{ask.title}</Txt>
          {!!ask.body && <Txt center c={color.soft}>{ask.body}</Txt>}
          <Btn label={ask.yes} t={ask.danger ? 'red' : 'green'} onPress={go} />
          {!ask.info && <Btn label={t.cancel} kind="line" onPress={close} />}
        </View>
      </View>
    </Modal>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.s }}>
      <Txt s="lead" w="bold" heading>{title}</Txt>
      {children}
    </View>
  );
}
