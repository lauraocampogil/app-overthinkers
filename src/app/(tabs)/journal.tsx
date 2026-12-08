import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChevronIcon } from '@/components/icons';
import { fs, okio as brand, radius } from '@/theme';
import { parse } from '@/lib/dates';
import { fullDay } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, gutter, type } from '@/theme';
import { Ambient } from '@/components/ui';

const MOODS = ['Heavy', 'Low', 'Okay', 'Good', 'Glowing'];

/** Every day you wrote, newest first. Private: it never leaves the phone. */
export default function Journal() {
  const s = useOkio();
  const days = Object.keys(s.entries).filter((d) => {
    const e = s.entries[d];
    return e.morning?.text || e.evening?.sign || e.evening?.gratitude?.some((x) => x.trim()) || e.midday?.done || e.morning?.reps?.length;
  }).sort().reverse();
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Ambient />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.h1}>Journal</Text>
        <Text style={[type.muted, { marginTop: -16 }]}>Only on this phone. Nobody else reads it.</Text>
        {days.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Your first page is waiting.</Text>
            <Text style={type.muted}>Manifest a goal this morning or close the day tonight, and it lands here.</Text>
          </View>
        ) : (
          days.map((d) => {
            const e = s.entries[d];
            const preview = e.morning?.text?.trim() || e.evening?.sign?.trim() || e.evening?.gratitude?.filter((x) => x.trim()).join(' · ') || e.midday?.action || 'Affirmation reps';
            return (
              <Pressable key={d} accessibilityRole="button" onPress={() => router.push({ pathname: '/entry/[date]', params: { date: d } })} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
                <View style={[styles.date, fullDay(e, s.method) && { backgroundColor: brand.mist }]}>
                  <Text style={[styles.dateNum, fullDay(e, s.method) && { color: brand.deep }]}>{parse(d).getDate()}</Text>
                  <Text style={[styles.dateMon, fullDay(e, s.method) && { color: brand.deep }]}>{parse(d).toLocaleDateString('en-GB', { month: 'short' })}</Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.title} numberOfLines={1}>{parse(d).toLocaleDateString('en-GB', { weekday: 'long' })}{e.evening?.mood ? ` · ${MOODS[e.evening.mood - 1]}` : ''}</Text>
                  <Text style={type.muted} numberOfLines={2}>{preview}</Text>
                </View>
                <ChevronIcon />
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 24 },
  h1: { fontFamily: fonts.semibold, fontSize: fs.display, lineHeight: 44, letterSpacing: -1.6, color: colors.ink },
  empty: { borderRadius: radius.lg, backgroundColor: colors.card, padding: 20, gap: 8 },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: -8 },
  date: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  dateNum: { fontFamily: fonts.num, fontSize: fs.heading, lineHeight: 22, color: colors.ink },
  dateMon: { fontFamily: fonts.medium, fontSize: fs.label, color: colors.muted },
  title: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
});
