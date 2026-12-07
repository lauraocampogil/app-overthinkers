import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Level } from '@/components/arc';
import { ChevronIcon } from '@/components/icons';
import { Dock, Screen, TopBar, tap } from '@/components/ui';
import { ARCS, type ArcCategory } from '@/data/arcs';
import { daysBetween, todayIso } from '@/lib/arc-logic';
import { isPro, useArc } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

const FILTERS: { key: 'all' | ArcCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: '75', label: '75 series' },
  { key: 'detox', label: 'Detox' },
  { key: 'focus', label: 'Focus' },
  { key: 'season', label: 'Seasonal' },
];

export default function Arcs() {
  const [filter, setFilter] = useState<'all' | ArcCategory>('all');
  const active = useArc((s) => s.active);
  const pro = isPro(useArc((s) => s.plan));
  const list = ARCS.filter((a) => filter === 'all' || a.category === filter);

  return (
    <Screen>
      <TopBar active="arcs" />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={[type.hero, { marginHorizontal: 4 }]}>Arcs</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} style={{ marginHorizontal: -20 }}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.key}
              onPress={() => {
                tap();
                setFilter(f.key);
              }}
              style={[styles.chip, filter === f.key && styles.chipOn]}
              accessibilityRole="tab"
              accessibilityState={{ selected: filter === f.key }}
            >
              <Text style={[styles.chipText, filter === f.key && { color: colors.white }]}>{f.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {list.map((a) => {
          const live = active?.arcId === a.id;
          const soon = a.startsOn ? Math.max(0, daysBetween(todayIso(), a.startsOn)) : null;
          return (
            <Pressable key={a.id} onPress={() => router.push({ pathname: '/arc/[id]', params: { id: a.id } })} style={({ pressed }) => [styles.arc, pressed && { transform: [{ scale: 0.99 }] }]}>
              <View style={[styles.tile, live && { backgroundColor: colors.ink }]}>
                <Text style={[styles.tileNum, live && { color: colors.white }]}>{soon ?? a.days}</Text>
                <Text style={[styles.tileSub, live && { color: '#9B9B9B' }]}>{soon !== null ? 'days to go' : 'days'}</Text>
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.arcName}>{a.name}</Text>
                  {a.pro && !pro ? (
                    <View style={styles.pro}>
                      <Text style={styles.proText}>PRO</Text>
                    </View>
                  ) : null}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Level value={a.level} />
                  <Text style={type.muted}>{live ? 'Active' : `${a.rules.length} rules a day`}</Text>
                </View>
              </View>
              <ChevronIcon />
            </Pressable>
          );
        })}
      </ScrollView>
      <Dock />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingBottom: 150, gap: 10 },
  filters: { gap: 6, paddingHorizontal: 20, paddingVertical: 6 },
  chip: { height: 36, paddingHorizontal: 15, borderRadius: 18, backgroundColor: colors.card, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
  arc: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderColor: colors.line, borderRadius: 24, padding: 12, paddingRight: 16 },
  tile: { width: 72, height: 72, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  tileNum: { fontFamily: fonts.num, fontSize: 30, lineHeight: 32, color: colors.ink },
  tileSub: { fontFamily: fonts.semibold, fontSize: 10, color: colors.muted },
  arcName: { fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.4, color: colors.ink },
  pro: { backgroundColor: colors.ink, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  proText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.white, letterSpacing: 0.4 },
});
