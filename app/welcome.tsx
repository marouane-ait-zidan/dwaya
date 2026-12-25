import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Lang } from '../src/core/types';
import { dictionaries } from '../src/i18n';
import { useApp } from '../src/state/AppContext';
import { Btn, Txt } from '../src/ui/kit';
import { MedArt } from '../src/ui/MedArt';
import { sky, space } from '../src/ui/theme';

export default function Welcome() {
  const { save } = useApp();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const pick = async (lang: Lang) => { await save({ lang }); router.push('/onboarding'); };
  const langs: Lang[] = ['ary', 'ar', 'fr'];
  return (
    <View style={{ flex: 1, backgroundColor: sky.morning.back, paddingTop: inset.top }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.l, gap: space.l, paddingBottom: inset.bottom + space.l }}>
        <View style={{ alignItems: 'center', gap: space.s }}>
          <MedArt form="capsule" color="green" size={148} />
          <Txt s="hero" w="bold" center heading>دوايا · Dwaya</Txt>
        </View>
        <View style={{ gap: space.m }}>
          <Txt center w="semi">{dictionaries.ary.chooseLang}</Txt>
          <Txt center w="semi">{dictionaries.fr.chooseLang}</Txt>
          {langs.map((l) => <Btn key={l} big label={dictionaries[l].langName} onPress={() => pick(l)} />)}
        </View>
      </ScrollView>
    </View>
  );
}
