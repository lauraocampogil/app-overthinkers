import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useOkio } from '@/store/okio';
import { colors, fonts, fs, radius } from '@/theme';

import { tap } from './ui';

/** No colours on the bar: white for the current tab, grey for the rest. */
const OFF = colors.tabOff;
const TABS: Record<string, (p: { color: string }) => React.JSX.Element> = {
  index: TodayBlob,
  goals: GoalBlob,
  journal: JournalBlob,
  profile: YouBlob,
};

/** Floating black pill; each tab shows its icon with its name under it. The current tab sits on a white pill. */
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
  const Icon = TABS[name] ?? TABS.index;
  const avatar = useOkio((s) => s.avatar);
  const scale = useSharedValue(on ? 1 : 0.9);
  useEffect(() => {
    scale.value = withSpring(on ? 1 : 0.9, { damping: 12, stiffness: 220 });
  }, [on, scale]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const color = on ? colors.ink : OFF;
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={title} onPress={onPress} style={styles.tab} hitSlop={4}>
      <Animated.View style={[styles.icon, on && styles.iconOn, pop]}>
        {name === 'profile' && avatar ? (
          <Image source={{ uri: avatar }} style={[styles.avatar, { borderColor: color }]} />
        ) : (
          <Icon color={color} />
        )}
        <Text style={[styles.label, { color }]} numberOfLines={1}>{title}</Text>
      </Animated.View>
    </Pressable>
  );
}

/* Soft, rounded, filled shapes (no outlines), drawn on a 32 grid. */
function TodayBlob({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 32 32">
      <Path fill={color} d="M16 3.5c2.2 0 3.3 2 4.6 2.9 1.4 1 3.8.9 5 2.6 1.1 1.6.3 3.7.8 5.4.5 1.6 2.1 3 1.6 5-.5 2-2.7 2.6-3.7 4-1 1.5-1.2 4-3.2 4.8-1.9.7-3.6-.8-5.1-.8-1.6 0-3.2 1.5-5.1.8-2-.8-2.2-3.3-3.2-4.8-1-1.4-3.2-2-3.7-4-.5-2 1.1-3.4 1.6-5 .5-1.7-.3-3.8.8-5.4 1.2-1.7 3.6-1.6 5-2.6C12.7 5.5 13.8 3.5 16 3.5z" />
    </Svg>
  );
}
function JournalBlob({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 32 32">
      <Path fill={color} d="M9 3.5h12.5a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H9a3 3 0 0 1-3-3v-19a3 3 0 0 1 3-3zm2.5 6.5a1.3 1.3 0 0 0 0 2.6h8a1.3 1.3 0 0 0 0-2.6zm0 5a1.3 1.3 0 0 0 0 2.6h5a1.3 1.3 0 0 0 0-2.6z" />
    </Svg>
  );
}
function GoalBlob({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 32 32">
      <Path fill={color} d="M16 3c1.2 0 1.9 1 2.4 2.6l1.3 4.1 4.3.2c1.7.1 2.8.6 3.1 1.7.4 1.1-.3 2.1-1.6 3.1l-3.4 2.6 1.2 4.2c.5 1.6.4 2.8-.5 3.5-.9.7-2.1.4-3.5-.5L16 22l-3.3 2.5c-1.4.9-2.6 1.2-3.5.5-.9-.7-1-1.9-.5-3.5l1.2-4.2-3.4-2.6c-1.3-1-2-2-1.6-3.1.3-1.1 1.4-1.6 3.1-1.7l4.3-.2 1.3-4.1C14.1 4 14.8 3 16 3z" />
    </Svg>
  );
}
function YouBlob({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 32 32">
      <Path fill={color} d="M16 3.5c3.2 0 5.6 2.6 5.6 5.9 0 2.3-1.1 4.1-2.6 5.1 4.6 1.2 8 4.6 8 9 0 2.8-2 4-4.6 4H9.6c-2.6 0-4.6-1.2-4.6-4 0-4.4 3.4-7.8 8-9-1.5-1-2.6-2.8-2.6-5.1 0-3.3 2.4-5.9 5.6-5.9z" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', width: 328, height: 68, backgroundColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: 6, shadowColor: colors.ink, shadowOpacity: 0.18, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 10 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 74, height: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontFamily: fonts.medium, fontSize: fs.label, letterSpacing: 0.1 },
  iconOn: { backgroundColor: colors.white },
  avatar: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: 1.5 },
});
