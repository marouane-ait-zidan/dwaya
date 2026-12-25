import { router, Tabs, type Href } from 'expo-router';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../src/state/AppContext';
import { Icon, type IconName } from '../../src/ui/Icon';
import { Row, Txt } from '../../src/ui/kit';
import { color, radius, tone } from '../../src/ui/theme';

export default function TabsLayout() {
  const { t } = useApp();
  const inset = useSafeAreaInsets();
  const tabs: { name: string; href: Href; icon: IconName; label: string }[] = [
    { name: 'today', href: '/today', icon: 'sun', label: t.tabToday },
    { name: 'history', href: '/history', icon: 'calendar', label: t.tabHistory },
    { name: 'help', href: '/help', icon: 'phone', label: t.tabHelp },
  ];
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state }) => (
        <Row gap={8} style={{ backgroundColor: color.paper, borderTopWidth: 1, borderColor: color.hair, paddingHorizontal: 8, paddingTop: 8, paddingBottom: inset.bottom + 8 }}>
          {tabs.map((tab) => {
            const on = state.routes[state.index].name === tab.name;
            return (
              <Pressable
                key={tab.name}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected: on }}
                onPress={() => router.navigate(tab.href)}
                style={{ flex: 1, minHeight: 68, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? tone.blue.wash : 'transparent' }}
              >
                <Icon name={tab.icon} color={on ? tone.blue.ink : color.soft} size={30} weight={on ? 3 : 2.4} />
                <Txt s="note" w={on ? 'bold' : 'regular'} c={on ? tone.blue.ink : color.soft} center lines={1}>{tab.label}</Txt>
              </Pressable>
            );
          })}
        </Row>
      )}
    >
      {tabs.map((tab) => <Tabs.Screen key={tab.name} name={tab.name} />)}
    </Tabs>
  );
}
