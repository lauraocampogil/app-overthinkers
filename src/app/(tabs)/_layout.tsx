import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/TabBar';
import { useT } from '@/i18n';

/** The four places: today, your goals, the journal and you. */
export default function TabsLayout() {
  const t = useT();
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tabs.Screen name="index" options={{ title: t('tab.today') }} />
      <Tabs.Screen name="goals" options={{ title: t('tab.goals') }} />
      <Tabs.Screen name="journal" options={{ title: t('tab.journal') }} />
      <Tabs.Screen name="profile" options={{ title: t('tab.you') }} />
    </Tabs>
  );
}
