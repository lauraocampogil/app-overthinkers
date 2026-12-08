import type { BottomTabBarProps } from 'expo-router/tabs';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccent } from '@/lib/accent';
import { useArc } from '@/store/arc';
import { colors, fonts } from '@/theme';

import { GridIcon, HomeIcon, UsersIcon } from './icons';
import { tap } from './ui';

/** Bottom tab bar: icon + label, the active tab tinted with the person's Okio colour. */
export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { accent, soft } = useAccent();
  const avatar = useArc((s) => s.avatar);
  const name = useArc((s) => s.name);
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      {state.routes.map((route, i) => {
        const on = state.index === i;
        const color = on ? colors.ink : colors.faint;
        const title = descriptors[route.key].options.title ?? route.name;
        const icon =
          route.name === 'index' ? <HomeIcon color={color} /> :
          route.name === 'arcs' ? <GridIcon color={color} /> :
          route.name === 'squad' ? <UsersIcon color={color} /> :
          avatar ? <Image source={{ uri: avatar }} style={[styles.av, on && { borderColor: accent }]} /> :
          <View style={[styles.av, styles.avEmpty, on && { borderColor: accent }]}><Text style={styles.avText}>{(name.trim()[0] ?? 'Y').toUpperCase()}</Text></View>;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={title}
            onPress={() => {
              if (on) return;
              tap();
              navigateToTab(route.key);
            }}
            style={styles.tab}
          >
            <View style={[styles.iconWrap, on && { backgroundColor: soft }]}>{icon}</View>
            <Text style={[styles.label, { color }]}>{title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: 8, paddingHorizontal: 8 },
  tab: { flex: 1, alignItems: 'center', gap: 4, minHeight: 48 },
  iconWrap: { width: 56, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.medium, fontSize: 12, letterSpacing: 0.1 },
  av: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: 'transparent' },
  avEmpty: { backgroundColor: colors.cardDeep, alignItems: 'center', justifyContent: 'center' },
  avText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.ink },
});
