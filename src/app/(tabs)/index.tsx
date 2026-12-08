import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Board } from '@/components/arc';
import { CameraIcon, CheckIcon, FlameIcon, PlusIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { MeasuredRow } from '@/components/measured';
import { PrimaryButton, success, tap } from '@/components/ui';
import { arcById } from '@/data/arcs';
import { useAccent } from '@/lib/accent';
import { addDays, dayNumber, emptyDay, missedDay, missionFor, progress, stepsLeft, streak, todayIso } from '@/lib/arc-logic';
import { useMascot } from '@/lib/mascot';
import { measure, missionVerify } from '@/lib/measure';
import { takeProof } from '@/lib/proof';
import { arcScore, questsFor, rankFor } from '@/lib/progression';
import { useHealth } from '@/lib/useHealth';
import { isPro, maxArcs, useArc } from '@/store/arc';
import { colors, fonts, gutter, type } from '@/theme';

export default function Today() {
  const s = useArc();
  const t = todayIso();
  const accent = useAccent();
  const okio = useMascot();
  const health = useHealth();

  const derived = useMemo(() => {
    if (!s.active) return null;
    const arc = arcById(s.active.arcId)!;
    const d = s.days[t] ?? emptyDay(arc);
    const n = dayNumber(arc, s.active.start, t);
    const doneIdx = new Set<number>();
    for (let i = 0; i < arc.days; i++) if (s.days[addDays(s.active.start, i)]?.done && addDays(s.active.start, i) !== t) doneIdx.add(i);
    return { arc, d, n, doneIdx, left: stepsLeft(d), p: progress(d), st: streak(s.days, s.active.start, t) };
  }, [s.active, s.days, t]);

  if (!s.onboarded) return <Redirect href="/onboarding" />;

  const after = (locked: boolean) => {
    if (locked) {
      success();
      router.push('/celebrate');
    }
  };

  if (!derived) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={{ padding: gutter, gap: 16, flex: 1, justifyContent: 'center' }}>
          <Mascot seed={okio.seed} size={140} mood="calm" color={0} bond={0} />
          <Text style={type.title}>No arc running</Text>
          <Text style={type.muted}>Pick an arc and start day 1 today.</Text>
          <PrimaryButton label="Browse arcs" onPress={() => router.navigate('/arcs')} />
        </View>
      </SafeAreaView>
    );
  }

  const { arc, d, n, doneIdx, left, p, st } = derived;
  const missed = s.active ? missedDay(s.days, s.active.start, t, s.handled) : null;
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const total = d.rules.length + 2;
  const score = arcScore(d, st, arc.days);
  const rank = rankFor(Object.values(s.days).filter((x) => x.done).length);
  const quests = questsFor(n);
  const qDone = s.quests[t] ?? [false, false];
  const mission = missionFor(arc, n);
  const runs = [s.active!, ...s.others.map((r) => r.active)];
  const canAdd = isPro(s.plan) && runs.length < maxArcs(s.plan);
  const says = !left
    ? `Day ${n} is ours. See you tomorrow.`
    : okio.mood === 'tired'
      ? `Your streak is at risk. ${left} left, we can still make it.`
      : n === 1
        ? `Day 1. I'm grey for now. Lock in all ${arc.days} days and I light up completely.`
        : `${left} left. I'm right here with you.`;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={type.label}>{date}</Text>
            <Text style={styles.h1}>
              Day {n}
              <Text style={styles.h1Of}> of {arc.days}</Text>
            </Text>
          </View>
          <View style={styles.streak} accessibilityLabel={`${st} day streak`}>
            <FlameIcon size={16} />
            <Text style={styles.streakText}>{st}</Text>
          </View>
        </View>

        {runs.length > 1 || canAdd ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={{ marginHorizontal: -gutter }}>
            {runs.map((r) => {
              const a = arcById(r.arcId)!;
              const on = r.arcId === s.active!.arcId;
              return (
                <Pressable
                  key={r.arcId}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    if (on) return;
                    tap();
                    s.switchArc(r.arcId);
                  }}
                  style={[styles.chip, on && { backgroundColor: colors.ink }]}
                >
                  <Text style={[styles.chipText, on && { color: colors.white }]}>{a.name}</Text>
                </Pressable>
              );
            })}
            {canAdd ? (
              <Pressable accessibilityRole="button" onPress={() => router.navigate('/arcs')} style={[styles.chip, styles.chipAdd]}>
                <PlusIcon size={16} />
                <Text style={styles.chipText}>Add an arc</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        ) : null}

        {missed ? (
          <View style={styles.miss}>
            <Text style={[type.label, { color: '#9B9B9B' }]}>Yesterday</Text>
            <Text style={[type.h2, { color: colors.white }]}>You missed day {n - 1}.</Text>
            <Text style={styles.missText}>
              {arc.strict ? 'One rule above all: miss a task and you restart at day 1. Day 1 is today.' : 'It happens. One missed day does not erase the work. What matters is today.'}
            </Text>
            {!arc.strict && s.freezes > 0 ? <PrimaryButton variant="light" label={`Use a streak freeze (${s.freezes} left)`} onPress={s.useFreeze} /> : null}
            {arc.strict ? (
              <PrimaryButton variant="light" label="Restart at day 1" onPress={s.restartArc} />
            ) : (
              <Pressable onPress={s.keepGoing} style={styles.missGhost}>
                <Text style={styles.missGhostText}>Keep going, reset my streak</Text>
              </Pressable>
            )}
          </View>
        ) : null}

        <LinearGradient colors={[accent.soft, colors.bg]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.hero}>
          <View style={styles.heroTop}>
            <Mascot seed={okio.seed} size={112} mood={okio.mood} color={okio.color} bond={okio.bond} />
            <View style={styles.bubble}>
              <Text style={styles.bubbleText}>{says}</Text>
            </View>
          </View>
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>{left ? `${total - left} of ${total} done` : 'Day locked in'}</Text>
            <Text style={[styles.progressText, { color: accent.deep }]}>{Math.round(p * 100)}%</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: `${Math.round(p * 100)}%`, backgroundColor: accent.accent }]} />
          </View>
        </LinearGradient>

        <View>
          <Text style={styles.section}>Today's rules</Text>
          <View style={styles.card}>
            {arc.rules.map((r, i) => (
              <MeasuredRow
                key={r.title}
                title={r.title}
                kind={r.verify.kind}
                m={measure(r.verify, d.log?.[`r${i}`], health.data)}
                accent={accent}
                onPress={() => router.push({ pathname: '/rule/[key]', params: { key: `r${i}` } })}
              />
            ))}
            <MeasuredRow
              title={mission}
              kind={missionVerify(mission).kind}
              m={measure(missionVerify(mission), d.log?.m, health.data)}
              accent={accent}
              onPress={() => router.push({ pathname: '/rule/[key]', params: { key: 'm' } })}
              last
            />
          </View>
        </View>

        <View>
          <Text style={styles.section}>Today's photo</Text>
          {d.proof ? (
            <View style={styles.photo}>
              <Image source={{ uri: d.proof }} style={StyleSheet.absoluteFill} accessibilityLabel="Today's proof photo" />
              <View style={styles.photoTag}>
                <CheckIcon size={12} />
                <Text style={styles.photoTagText}>Shared {d.proofAt ? `at ${d.proofAt}` : ''}</Text>
              </View>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={async () => {
                const uri = await takeProof();
                if (uri) after(s.setProof(uri));
              }}
              style={({ pressed }) => [styles.proof, pressed && { opacity: 0.8 }]}
            >
              <View style={[styles.proofIc, { backgroundColor: accent.accent }]}>
                <CameraIcon />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.proofTitle}>Share today's photo</Text>
                <Text style={type.muted}>{s.active?.mode === 'solo' ? 'Your daily proof. Goes in your album.' : 'Your squad sees it. No photo, no day.'}</Text>
              </View>
            </Pressable>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.boardTop}>
            <Text style={styles.section}>{arc.name}</Text>
            <Text style={type.label}>{arc.days - n} days to go</Text>
          </View>
          <Board total={arc.days} doneIdx={doneIdx} todayIdx={n - 1} todayDone={d.done} fill={accent.accent} />
        </View>

        <View style={styles.stats}>
          <Pressable style={styles.stat} onPress={() => router.navigate('/profile')} accessibilityLabel={`Arc Score ${score}`}>
            <Text style={type.label}>Arc Score</Text>
            <Text style={styles.statNum}>{score}</Text>
          </Pressable>
          <Pressable style={styles.stat} onPress={() => router.navigate('/profile')} accessibilityLabel={`Rank ${rank.name}`}>
            <Text style={type.label}>Rank</Text>
            <Text style={styles.statName} numberOfLines={1}>{rank.name}</Text>
          </Pressable>
          <Pressable style={styles.stat} onPress={() => router.push('/shop')} accessibilityLabel={`${s.embers} embers, open the shop`}>
            <Text style={type.label}>Embers</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <FlameIcon size={16} />
              <Text style={styles.statNum}>{s.embers}</Text>
            </View>
          </Pressable>
        </View>

        <View>
          <Text style={styles.section}>Side quests · +8 embers</Text>
          <View style={styles.card}>
            {quests.map((q, i) => (
              <Pressable
                key={q}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: qDone[i] }}
                onPress={() => {
                  if (qDone[i]) return;
                  tap();
                  s.completeQuest(i as 0 | 1);
                }}
                style={[styles.quest, i === 0 && styles.sep]}
              >
                <View style={[styles.qBox, qDone[i] && { backgroundColor: accent.accent, borderColor: accent.accent }]}>{qDone[i] ? <CheckIcon size={12} /> : null}</View>
                <Text style={[type.bodyStrong, { flex: 1 }, qDone[i] && { color: colors.muted }]}>{q}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 24 },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  h1: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 44, letterSpacing: -1.6, color: colors.ink, marginTop: 4 },
  h1Of: { fontFamily: fonts.medium, fontSize: 20, letterSpacing: -0.4, color: colors.faint },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: '#FFF1EA' },
  streakText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.fire },
  chips: { paddingHorizontal: gutter, gap: 8, marginTop: -8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.card },
  chipAdd: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed' },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  hero: { borderRadius: 32, padding: 20, gap: 12 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bubble: { flex: 1, backgroundColor: colors.bg, borderRadius: 20, borderTopLeftRadius: 4, paddingHorizontal: 16, paddingVertical: 12 },
  bubbleText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.ink },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  progressText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(10,10,10,0.08)', overflow: 'hidden' },
  trackFill: { height: 8, borderRadius: 4 },
  section: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 24, letterSpacing: -0.5, color: colors.ink, marginBottom: 12 },
  card: { backgroundColor: colors.bg, borderRadius: 24, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, paddingVertical: 4 },
  boardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 16 },
  photo: { height: 240, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.card },
  photoTag: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(10,10,10,0.72)', paddingHorizontal: 12, height: 28, borderRadius: 14 },
  photoTagText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  proof: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: 24, backgroundColor: colors.card },
  proofIc: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  proofTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink, marginBottom: 2 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 20, padding: 12, gap: 4 },
  statNum: { fontFamily: fonts.num, fontSize: 28, lineHeight: 32, letterSpacing: -0.8, color: colors.ink },
  statName: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 32, letterSpacing: -0.3, color: colors.ink },
  quest: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  sep: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  qBox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  miss: { backgroundColor: colors.ink, borderRadius: 24, padding: 20, gap: 12 },
  missText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20, color: '#BDBDBD' },
  missGhost: { height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: '#3A3A3A', alignItems: 'center', justifyContent: 'center' },
  missGhostText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
});
