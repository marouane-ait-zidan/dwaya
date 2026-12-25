import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { I18nManager, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ary } from '../src/i18n/ary';
import { fr } from '../src/i18n/fr';
import { AppProvider } from '../src/state/AppContext';
import { FeedbackScreen } from '../src/ui/FeedbackScreen';
import { color, font, radius, size, space } from '../src/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
// Direction follows the language picked in the app (see useDir), so the phone must not mirror it a second time.
I18nManager.allowRTL(false);

/** Shown when the database cannot open. It never deletes anything. */
function Failed({ retry }: { retry: () => void }) {
  useEffect(() => { SplashScreen.hideAsync().catch(() => {}); }, []);
  const line = (text: string, big = false) => (
    <Text style={{ fontFamily: big ? font.bold : font.regular, fontSize: big ? size.title : size.body, lineHeight: big ? 40 : 30, textAlign: 'center', color: color.ink }}>{text}</Text>
  );
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: space.l, gap: space.m, backgroundColor: color.ground }}>
      {line(ary.errorTitle, true)}{line(ary.errorBody)}{line(fr.errorBody)}
      <Pressable accessibilityRole="button" onPress={retry} style={{ minHeight: 80, borderRadius: radius.l, backgroundColor: color.blue, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.bold, fontSize: size.lead, color: color.white }}>{ary.retry} · {fr.retry}</Text>
      </Pressable>
    </View>
  );
}

function Ready({ children }: { children: ReactNode }) {
  useEffect(() => { SplashScreen.hideAsync().catch(() => {}); }, []);
  return <>{children}</>;
}

export default function RootLayout() {
  const [fonts, fontError] = useFonts({
    [font.regular]: require('@expo-google-fonts/readex-pro/400Regular/ReadexPro_400Regular.ttf'),
    [font.semi]: require('@expo-google-fonts/readex-pro/600SemiBold/ReadexPro_600SemiBold.ttf'),
    [font.bold]: require('@expo-google-fonts/readex-pro/700Bold/ReadexPro_700Bold.ttf'),
  });
  if (!fonts && !fontError) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppProvider loading={null} failed={(retry) => <Failed retry={retry} />}>
        <Ready>
          <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: color.ground } }} />
          <FeedbackScreen />
        </Ready>
      </AppProvider>
    </SafeAreaProvider>
  );
}
