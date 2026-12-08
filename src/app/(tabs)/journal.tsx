import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlobBlock } from '@/components/blob';
import { ChevronIcon } from '@/components/icons';
import { feelingById } from '@/data/feelings';
import { useT } from '@/i18n';
import { addDays, parse, todayIso } from '@/lib/dates';
import { dayDone, journalDone, journalStats, worryStats } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius, space, type } from '@/theme';

/**
 * The journal: your progress first (days in a row, pages, words, and the worries that didn't happen),
 * a 4-week grid coloured by how you felt, then every page. Private: it never leaves the phone.
 */
export default function Journal() {
  const t = useT();
  const s = useOkio();
  const today = todayIso();
  const stats = journalStats(s.entries, today);
  const w = worryStats(s.worries);
  const days = Object.keys(s.entries).filter((d) => dayDone(s.entries[d])).sort().reverse();
  const grid = Array.from({ length: 28 }, (_, k) => addDays(today, k - 27));
  const feelingOf = (d: string) => s.entries[d]?.journal?.evening?.feeling ?? s.entries[d]?.journal?.morning?.feeling;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 4 }}>
          <Text style={styles.h1}>{t('journal.title')}</Text>
          <Text style={type.muted}>{t('journal.private')}</Text>
        </View>

        <View style={styles.stats}>
          <Stat n={stats.run} label={t('stat.run')} />
          <Stat n={stats.pages} label={t('stat.pages')} />
          <Stat n={stats.words} label={t('stat.words')} />
        </View>

        <BlobBlock color={okio.role.close} seed={5} style={styles.worries}>
          <Text style={[type.overline, { color: colors.ink, opacity: 0.6 }]}>{t('journal.worries')}</Text>
          {w.checked ? (
            <>
              <Text style={styles.big}>{w.didnt}<Text style={styles.bigOf}> / {w.checked}</Text></Text>
              <Text style={styles.worriesText}>{t('journal.worriesLine', { didnt: w.didnt, checked: w.checked })}</Text>
            </>
          ) : (
            <Text style={styles.worriesText}>{t('journal.worriesNone')}</Text>
          )}
          {w.waiting ? <Text style={[styles.worriesText, { opacity: 0.6 }]}>{t('journal.waiting', { n: w.waiting })}</Text> : null}
        </BlobBlock>

        <View style={styles.gridCard}>
          <Text style={type.label}>{t('journal.grid')}</Text>
          <View style={styles.grid}>
            {grid.map((d) => {
              const on = s.entries[d] && journalDone(s.entries[d]);
              const f = feelingById(feelingOf(d));
              return <View key={d} accessibilityLabel={`${d}${f ? `, ${t(f.key)}` : ''}`} style={[styles.cell, on && { backgroundColor: f?.color ?? colors.ink }, d === today && styles.cellToday]} />;
            })}
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <Text style={styles.section}>{t('journal.pages')}</Text>
          {days.length === 0 ? (
            <Text style={type.muted}>{t('journal.empty')}</Text>
          ) : (
            days.map((d) => {
              const e = s.entries[d];
              const p = e.journal?.evening ?? e.journal?.morning;
              const preview = p?.tomorrow || p?.good || p?.step?.text || p?.thoughts?.[0]?.text || e.morning?.text || e.evening?.sign || '';
              const f = feelingById(feelingOf(d));
              return (
                <Pressable key={d} accessibilityRole="button" onPress={() => router.push({ pathname: '/entry/[date]', params: { date: d } })} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
                  <View style={[styles.date, f ? { backgroundColor: f.color } : null]}>
                    <Text style={styles.dateNum}>{parse(d).getDate()}</Text>
                    <Text style={styles.dateMon}>{parse(d).toLocaleDateString(t.locale, { month: 'short' })}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.rowTitle} numberOfLines={1}>{parse(d).toLocaleDateString(t.locale, { weekday: 'long' })}{f ? ` · ${t(f.key)}` : ''}</Text>
                    {preview ? <Text style={type.muted} numberOfLines={1}>{preview}</Text> : null}
                  </View>
                  <ChevronIcon />
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statNum}>{n}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 24, paddingBottom: 140, gap: space.x3 },
  h1: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  section: { fontFamily: fonts.semibold, fontSize: fs.heading, color: colors.ink, letterSpacing: -0.4 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 2 },
  statNum: { fontFamily: fonts.num, fontSize: fs.display, color: colors.ink },
  statLabel: { fontFamily: fonts.medium, fontSize: fs.caption, color: colors.muted },
  worries: { borderRadius: radius.lg, padding: 24, gap: 6 },
  big: { fontFamily: fonts.num, fontSize: fs.number, lineHeight: 52, letterSpacing: -1.6, color: colors.ink },
  bigOf: { fontSize: fs.title, color: colors.ink },
  worriesText: { fontFamily: fonts.medium, fontSize: fs.small, lineHeight: 21, color: colors.ink },
  gridCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 20, gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '12%', aspectRatio: 1, borderRadius: radius.xs, backgroundColor: colors.bg },
  cellToday: { borderWidth: 2, borderColor: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink, textTransform: 'capitalize' },
  date: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  dateNum: { fontFamily: fonts.num, fontSize: fs.heading, lineHeight: 22, color: colors.ink },
  dateMon: { fontFamily: fonts.medium, fontSize: fs.label, color: colors.ink, opacity: 0.6 },
});
