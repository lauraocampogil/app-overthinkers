import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlobBlock } from '@/components/blob';
import { ArrowIcon, ChevronIcon } from '@/components/icons';
import { MOODS } from '@/data/journal';
import { addDays, parse, todayIso } from '@/lib/dates';
import { journalDone, journalStats, unloadDone, type JournalWhen } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius, space, type } from '@/theme';

const MOOD_COLOR = [okio.role.close, okio.role.manifest, colors.cardDeep, okio.role.act, okio.role.you];

/**
 * The journal: today's guided page on top (morning, evening or both, as you set it), your progress
 * (days in a row, pages, words, the last 4 weeks), then every page. Private: it never leaves the phone.
 */
export default function Journal() {
  const s = useOkio();
  const t = todayIso();
  const e = s.entries[t] ?? {};
  const stats = journalStats(s.entries, t);
  const hour = new Date().getHours();
  const whens: JournalWhen[] = s.journalTime === 'both' ? ['morning', 'evening'] : [s.journalTime];
  // The page to offer now: the one that fits the clock, else the one still open.
  const open = whens.filter((w) => !journalDone(e, w));
  const now: JournalWhen | undefined = open.find((w) => (hour < 15 ? w === 'morning' : w === 'evening')) ?? open[0];

  const days = Object.keys(s.entries).filter((d) => journalDone(s.entries[d]) || unloadDone(s.entries[d]) || s.entries[d].morning?.text || s.entries[d].evening?.sign).sort().reverse();
  const grid = Array.from({ length: 28 }, (_, k) => addDays(t, k - 27));

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 4 }}>
          <Text style={styles.h1}>Journal</Text>
          <Text style={type.muted}>Only on this phone. Nobody else reads it.</Text>
        </View>

        {now ? (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/page/[when]', params: { when: now } })}>
            <BlobBlock color={now === 'morning' ? okio.role.manifest : okio.role.close} style={styles.cta}>
              <Text style={[type.overline, { color: colors.ink, opacity: 0.6 }]}>{now === 'morning' ? 'Morning page' : 'Evening page'} · 3 min</Text>
              <Text style={styles.ctaTitle}>{now === 'morning' ? 'Start the day with a clear head.' : 'Put the day down before bed.'}</Text>
              <View style={styles.ctaBtn}><Text style={styles.ctaBtnText}>Write or talk</Text><ArrowIcon color={colors.white} /></View>
            </BlobBlock>
          </Pressable>
        ) : (
          <View style={styles.doneCard}>
            <Text style={styles.cardTitle}>{whens.length > 1 ? 'Both pages done today.' : 'Today’s page is done.'}</Text>
            <Text style={type.muted}>Change when you journal in You.</Text>
          </View>
        )}

        <View style={{ gap: 16 }}>
          <Text style={styles.section}>Your progress</Text>
          <View style={styles.stats}>
            <Stat n={stats.run} label={stats.run === 1 ? 'day in a row' : 'days in a row'} />
            <Stat n={stats.pages} label={stats.pages === 1 ? 'page' : 'pages'} />
            <Stat n={stats.words} label="words" />
          </View>
          <View style={styles.gridCard}>
            <Text style={type.label}>Last 4 weeks</Text>
            <View style={styles.grid}>
              {grid.map((d) => {
                const de = s.entries[d];
                const mood = de?.journal?.evening?.mood ?? de?.journal?.morning?.mood;
                const on = de && journalDone(de);
                return <View key={d} accessibilityLabel={`${d}${on ? ', journaled' : ''}`} style={[styles.cell, on && { backgroundColor: mood ? MOOD_COLOR[mood - 1] : colors.ink }, d === t && styles.cellToday]} />;
              })}
            </View>
            <View style={styles.legend}>
              {MOODS.map((m, k) => (
                <View key={m} style={styles.legendItem}><View style={[styles.dot, { backgroundColor: MOOD_COLOR[k] }]} /><Text style={styles.legendText}>{m}</Text></View>
              ))}
            </View>
          </View>
        </View>

        <View style={{ gap: 16 }}>
          <Text style={styles.section}>Pages</Text>
          {days.length === 0 ? (
            <Text style={type.muted}>Your first page lands here.</Text>
          ) : (
            days.map((d) => {
              const de = s.entries[d];
              const first = de.journal?.evening?.answers[0]?.a || de.journal?.morning?.answers[0]?.a || de.unload?.thoughts?.[0]?.text || de.morning?.text || de.evening?.sign || '';
              const mood = de.journal?.evening?.mood ?? de.journal?.morning?.mood;
              return (
                <Pressable key={d} accessibilityRole="button" onPress={() => router.push({ pathname: '/entry/[date]', params: { date: d } })} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
                  <View style={[styles.date, mood ? { backgroundColor: MOOD_COLOR[mood - 1] } : null]}>
                    <Text style={styles.dateNum}>{parse(d).getDate()}</Text>
                    <Text style={styles.dateMon}>{parse(d).toLocaleDateString('en-GB', { month: 'short' })}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{parse(d).toLocaleDateString('en-GB', { weekday: 'long' })}{mood ? ` · ${MOODS[mood - 1]}` : ''}</Text>
                    <Text style={type.muted} numberOfLines={2}>{first}</Text>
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
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 140, gap: space.x3 },
  h1: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  section: { fontFamily: fonts.semibold, fontSize: fs.heading, color: colors.ink, letterSpacing: -0.4 },
  cta: { borderRadius: radius.lg, padding: 24, gap: 12 },
  ctaTitle: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 28, color: colors.ink, maxWidth: 260 },
  ctaBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', backgroundColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: 20, height: 44, marginTop: 4 },
  ctaBtnText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.white },
  doneCard: { borderRadius: radius.lg, backgroundColor: colors.card, padding: 24, gap: 4 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 2 },
  statNum: { fontFamily: fonts.num, fontSize: fs.display, color: colors.ink },
  statLabel: { fontFamily: fonts.medium, fontSize: fs.caption, color: colors.muted },
  gridCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 20, gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '12%', aspectRatio: 1, borderRadius: radius.xs, backgroundColor: colors.bg },
  cellToday: { borderWidth: 2, borderColor: colors.ink },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: radius.pill },
  legendText: { fontFamily: fonts.regular, fontSize: fs.label, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  date: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  dateNum: { fontFamily: fonts.num, fontSize: fs.heading, lineHeight: 22, color: colors.ink },
  dateMon: { fontFamily: fonts.medium, fontSize: fs.label, color: colors.ink, opacity: 0.6 },
});
