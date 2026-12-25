import { Image } from 'expo-image';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { MedColor, MedForm } from '../core/types';
import { photoUri } from '../services/photos';

export const pillColor: Record<MedColor, { base: string; dark: string; light: string }> = {
  white: { base: '#FFFFFF', dark: '#7D8C9C', light: '#FFFFFF' },
  yellow: { base: '#FFD54A', dark: '#8A6500', light: '#FFF0B8' },
  orange: { base: '#FF9A3D', dark: '#8F4300', light: '#FFD9B5' },
  pink: { base: '#F79AB9', dark: '#99294F', light: '#FFDCE8' },
  red: { base: '#E5533D', dark: '#7D1A0D', light: '#FFC5BB' },
  blue: { base: '#5B9BE6', dark: '#174B87', light: '#CFE3FA' },
  green: { base: '#5DB878', dark: '#175C2E', light: '#CDEFD7' },
  brown: { base: '#A9754F', dark: '#573017', light: '#E9D3C2' },
};

function Drawing({ form, color }: { form: MedForm; color: MedColor }) {
  const c = pillColor[color];
  const s = { stroke: c.dark, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const glass = { fill: '#FFFFFF', stroke: '#5A6B7D', strokeWidth: 3, strokeLinejoin: 'round' as const };
  switch (form) {
    case 'tablet':
      return (
        <G>
          <Circle cx={50} cy={50} r={29} fill={c.base} {...s} />
          <Path d="M50 27v46" {...s} />
          <Path d="M31 43a21 21 0 0111-13" stroke={c.light} strokeWidth={5} strokeLinecap="round" fill="none" />
        </G>
      );
    case 'oval':
      return (
        <G rotation={-24} origin="50,50">
          <Rect x={15} y={33} width={70} height={34} rx={17} fill={c.base} {...s} />
          <Path d="M50 34v32" {...s} />
          <Path d="M27 42h14" stroke={c.light} strokeWidth={5} strokeLinecap="round" />
        </G>
      );
    case 'capsule':
      return (
        <G rotation={-40} origin="50,50">
          <Path d="M50 34h18a16 16 0 010 32H50z" fill={color === 'white' ? '#E3E9EF' : '#FFFFFF'} {...s} />
          <Path d="M50 34H32a16 16 0 000 32h18z" fill={c.base} {...s} />
          <Path d="M31 42h11" stroke={c.light} strokeWidth={5} strokeLinecap="round" />
        </G>
      );
    case 'syrup':
      return (
        <G>
          <Rect x={39} y={12} width={22} height={13} rx={3} fill={c.dark} />
          <Path d="M42 25h16v8c0 4 12 6 12 16v31a7 7 0 01-7 7H37a7 7 0 01-7-7V49c0-10 12-12 12-16z" fill={c.base} {...s} />
          <Rect x={30} y={55} width={40} height={18} fill="#FFFFFF" {...s} />
        </G>
      );
    case 'drops':
      return (
        <G>
          <Path d="M43 12h14v12H43z" fill={c.dark} />
          <Path d="M36 24h28v34a6 6 0 01-6 6H42a6 6 0 01-6-6z" fill={c.base} {...s} />
          <Path d="M50 69c5 7 8 11 8 15a8 8 0 01-16 0c0-4 3-8 8-15z" fill="#8CC8F2" stroke="#174B87" strokeWidth={3} />
        </G>
      );
    case 'injection':
      return (
        <G rotation={45} origin="50,50">
          <Path d="M50 74v18" stroke="#5A6B7D" strokeWidth={3} />
          <Rect x={40} y={28} width={20} height={42} rx={3} {...glass} />
          <Rect x={41.5} y={46} width={17} height={22} fill={c.base} />
          <Path d="M45 70h10v5H45zM50 28V12M42 12h16M36 28h28" stroke={c.dark} strokeWidth={4} strokeLinecap="round" fill={c.dark} />
        </G>
      );
    case 'inhaler':
      return (
        <G>
          <Rect x={42} y={12} width={22} height={24} rx={4} {...glass} />
          <Path d="M37 32h32v44a6 6 0 01-6 6H27a5 5 0 01-5-5V67a5 5 0 015-5h10z" fill={c.base} {...s} />
        </G>
      );
    case 'cream':
      return (
        <G rotation={18} origin="50,50">
          <Path d="M32 16h36l-6 50H38z" fill={c.base} {...s} />
          <Rect x={40} y={67} width={20} height={16} rx={3} fill={c.dark} />
          <Path d="M39 34h22" stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />
        </G>
      );
    case 'sachet':
      return (
        <G>
          <Path d="M27 16h46v68H27z" fill={c.base} {...s} />
          <Path d="M27 26h46M27 74h46" {...s} strokeDasharray="4 5" />
          <Ellipse cx={50} cy={50} rx={13} ry={13} fill="#FFFFFF" {...s} />
        </G>
      );
  }
}

/** The caregiver's photo when there is one, otherwise a drawing in the real shape and colour. */
export function MedArt({ form, color, photo, size, label }: {
  form: MedForm; color: MedColor; photo?: string | null; size: number; label?: string;
}) {
  const uri = photo ? photoUri(photo) : null;
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      style={{
        width: size, height: size, borderRadius: size * 0.24, backgroundColor: '#E4ECEB', overflow: 'hidden',
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" />
      ) : (
        <Svg width={size} height={size} viewBox="4 4 92 92"><Drawing form={form} color={color} /></Svg>
      )}
    </View>
  );
}
