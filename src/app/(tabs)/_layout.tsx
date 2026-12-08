import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/TabBar';

/** The four places: today's rituals, the journal, the vision board and you. */
export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="journal" options={{ title: 'Journal' }} />
      <Tabs.Screen name="vision" options={{ title: 'Vision' }} />
      <Tabs.Screen name="profile" options={{ title: 'Her' }} />
    </Tabs>
  );
}
