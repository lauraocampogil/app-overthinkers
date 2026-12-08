import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Level } from '@/components/arc';
import { ChevronIcon } from '@/components/icons';
import { KindIcon } from '@/components/measured';
import { Screen, tap } from '@/components/ui';
import { ARCS, type ArcCategory } from '@/data/arcs';
import { daysBetween, todayIso } from '@/lib/arc-logic';
import { isPro, useArc } from '@/store/arc';
import { useAccent } from '@/lib/accent';
import { colors, fonts, gutter, type } from '@/theme';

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
  const others = useArc((s) => s.others);
  const accent = useAccent();
  const running = new Set([active?.arcId, ...others.map((r) => r.active.arcId)]);
  const pro = isPro(useArc((s) => s.plan));
  const list = ARCS.filter((a) => filter === 'all' || a.category === filter);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.h1}>Arcs</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} style={{ marginHorizontal: -gutter }}>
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
          const live = running.has(a.id);
          const soon = a.startsOn ? Math.max(0, daysBetween(todayIso(), a.startsOn)) : null;
          return (
            <Pressable key={a.id} onPress={() => router.push({ pathname: '/arc/[id]', params: { id: a.id } })} style={({ pressed }) => [styles.arc, pressed && { transform: [{ scale: 0.99 }] }]}>
              <View style={[styles.tile, live && { backgroundColor: accent.accent }]}>
                <Text style={[styles.tileNum, live && { color: colors.white }]}>{soon ?? a.days}</Text>
                <Text style={[styles.tileSub, live && { color: colors.white }]}>{soon !== null ? 'days to go' : 'days'}</Text>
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
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Level value={a.level} />
                  <Text style={type.muted}>{live ? 'Running' : `${a.rules.length} rules a day`}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {[...new Set(a.rules.map((r) => r.verify.kind))].map((k) => (
                    <View key={k} style={styles.kind}><KindIcon kind={k} size={14} color={colors.muted} /></View>
                  ))}
                </View>
              </View>
              <ChevronIcon />
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 12 },
  h1: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 44, letterSpacing: -1.6, color: colors.ink },
  kind: { width: 24, height: 24, borderRadius: 8, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  filters: { gap: 8, paddingHorizontal: gutter, paddingVertical: 8 },
  chip: { height: 36, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.card, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
  arc: { flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 1, borderColor: colors.line, borderRadius: 24, padding: 12, paddingRight: 16 },
  tile: { width: 72, height: 72, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  tileNum: { fontFamily: fonts.num, fontSize: 30, lineHeight: 32, color: colors.ink },
  tileSub: { fontFamily: fonts.semibold, fontSize: 10, color: colors.muted },
  arcName: { fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.4, color: colors.ink },
  pro: { backgroundColor: colors.ink, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  proText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.white, letterSpacing: 0.4 },
});
