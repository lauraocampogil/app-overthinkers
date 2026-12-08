import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useArc } from '@/store/arc';
import { fonts } from '@/theme';

import { tap } from './ui';

/** Each tab has its own colour, like stickers on a black pill. */
const TABS: Record<string, { color: string; Icon: (p: { color: string }) => React.JSX.Element }> = {
  index: { color: '#A98BFF', Icon: TodayBlob },
  arcs: { color: '#4CD964', Icon: ArcsBlob },
  squad: { color: '#FF5B3A', Icon: SquadBlob },
  profile: { color: '#FFC83D', Icon: YouBlob },
};

/** Floating black tab bar with soft, filled icons, each in its own colour. The current tab is brighter and a little bigger. */
export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom - 8, 8) }]} pointerEvents="box-none">
      <View style={styles.bar}>
        {state.routes.map((route, i) => (
          <Tab
            key={route.key}
            name={route.name}
            title={descriptors[route.key].options.title ?? route.name}
            on={state.index === i}
            onPress={() => {
              if (state.index === i) return;
              tap();
              navigateToTab(route.key);
            }}
          />
        ))}
      </View>
    </View>
  );
}

function Tab({ name, title, on, onPress }: { name: string; title: string; on: boolean; onPress: () => void }) {
  const tab = TABS[name] ?? TABS.index;
  const avatar = useArc((s) => s.avatar);
  const scale = useSharedValue(on ? 1 : 0.9);
  useEffect(() => {
    scale.value = withSpring(on ? 1 : 0.9, { damping: 12, stiffness: 220 });
  }, [on, scale]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const color = tab.color;
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={title} onPress={onPress} style={[styles.tab, { opacity: on ? 1 : 0.55 }]} hitSlop={4}>
      <Animated.View style={[styles.icon, pop]}>
        {name === 'profile' && avatar ? (
          <Image source={{ uri: avatar }} style={[styles.avatar, { borderColor: color }]} />
        ) : (
          <tab.Icon color={color} />
        )}
      </Animated.View>
      <Text style={[styles.label, { color }]} numberOfLines={1}>{title}</Text>
    </Pressable>
  );
}

/* Soft, rounded, filled shapes (no outlines), drawn on a 32 grid. */
function TodayBlob({ color }: { color: string }) {
  return (
    <Svg width={30} height={30} viewBox="0 0 32 32">
      <Path fill={color} d="M16 3.5c2.2 0 3.3 2 4.6 2.9 1.4 1 3.8.9 5 2.6 1.1 1.6.3 3.7.8 5.4.5 1.6 2.1 3 1.6 5-.5 2-2.7 2.6-3.7 4-1 1.5-1.2 4-3.2 4.8-1.9.7-3.6-.8-5.1-.8-1.6 0-3.2 1.5-5.1.8-2-.8-2.2-3.3-3.2-4.8-1-1.4-3.2-2-3.7-4-.5-2 1.1-3.4 1.6-5 .5-1.7-.3-3.8.8-5.4 1.2-1.7 3.6-1.6 5-2.6C12.7 5.5 13.8 3.5 16 3.5z" />
    </Svg>
  );
}
function ArcsBlob({ color }: { color: string }) {
  return (
    <Svg width={30} height={30} viewBox="0 0 32 32">
      <Path fill={color} d="M9.5 4.5h4a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3zM20.8 4.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM9.5 17.5h4a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3zM18.8 17.5h4a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3z" />
    </Svg>
  );
}
function SquadBlob({ color }: { color: string }) {
  return (
    <Svg width={30} height={30} viewBox="0 0 32 32">
      <Path fill={color} d="M11.5 5a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2zM21.5 7a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6zM11.5 16c4.6 0 8.3 2.9 8.3 6.6 0 2.4-1.7 3.4-4 3.4H7.2c-2.3 0-4-1-4-3.4 0-3.7 3.7-6.6 8.3-6.6zM21.8 16.6c3.9 0 7 2.5 7 5.6 0 2-1.4 3-3.3 3h-3.2c.6-.8.9-1.7.9-2.8 0-2.3-1-4.3-2.7-5.7.4 0 .8-.1 1.3-.1z" />
    </Svg>
  );
}
function YouBlob({ color }: { color: string }) {
  return (
    <Svg width={30} height={30} viewBox="0 0 32 32">
      <Path fill={color} d="M16 3.5c3.2 0 5.6 2.6 5.6 5.9 0 2.3-1.1 4.1-2.6 5.1 4.6 1.2 8 4.6 8 9 0 2.8-2 4-4.6 4H9.6c-2.6 0-4.6-1.2-4.6-4 0-4.4 3.4-7.8 8-9-1.5-1-2.6-2.8-2.6-5.1 0-3.3 2.4-5.9 5.6-5.9z" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  bar: { flexDirection: 'row', backgroundColor: '#0A0A0A', borderRadius: 32, paddingVertical: 12, paddingHorizontal: 8, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 10 },
  tab: { flex: 1, alignItems: 'center', gap: 4 },
  icon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 28, height: 28, borderRadius: 14, borderWidth: 2 },
  label: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.1 },
});
