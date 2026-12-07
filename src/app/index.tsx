import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Board, MissionCard, Ring, RuleRow } from '@/components/arc';
import { Mascot } from '@/components/Mascot';
import { useMascot } from '@/lib/mascot';
import { CameraIcon, CheckIcon, ChevronIcon, FlameIcon } from '@/components/icons';
import { Avatar, Dock, Label, Pill, PrimaryButton, Screen, SectionHead, TopBar, success, tap } from '@/components/ui';
import { arcById } from '@/data/arcs';
import { addDays, dayNumber, emptyDay, missedDay, missionFor, progress, stepsLeft, streak, todayIso } from '@/lib/arc-logic';
import { takeProof } from '@/lib/proof';
import { THEMES, arcScore, questsFor, rankFor } from '@/lib/progression';
import { useArc } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

export default function Today() {
  const s = useArc();
  const t = todayIso();

  const derived = useMemo(() => {
    if (!s.active) return null;
    const arc = arcById(s.active.arcId)!;
    const d = s.days[t] ?? emptyDay(arc);
    const n = dayNumber(arc, s.active.start, t);
    const doneIdx = new Set<number>();
    for (let i = 0; i < arc.days; i++) if (s.days[addDays(s.active.start, i)]?.done && addDays(s.active.start, i) !== t) doneIdx.add(i);
    return { arc, d, n, doneIdx, todayIdx: n - 1, left: stepsLeft(d), p: progress(d), st: streak(s.days, s.active.start, t) };
  }, [s.active, s.days, t]);

  if (!s.onboarded) return <Redirect href="/onboarding" />;

  const after = (locked: boolean) => {
    if (locked) {
      success();
      router.push('/celebrate');
    }
  };
  const proof = async () => {
    const uri = await takeProof();
    if (uri) after(s.setProof(uri));
  };

  if (!derived) {
    return (
      <Screen>
        <TopBar active="today" />
        <View style={{ padding: 20, gap: 16 }}>
          <Text style={type.title}>No arc running</Text>
          <Text style={type.muted}>Pick an arc and start day 1 today.</Text>
          <PrimaryButton label="Browse arcs" onPress={() => router.replace('/arcs')} />
        </View>
      </Screen>
    );
  }

  const { arc, d, n, doneIdx, todayIdx, left, p, st } = derived;
  const missed = s.active ? missedDay(s.days, s.active.start, t, s.handled) : null;
  const nextRule = d.rules.indexOf(false);
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const squad = s.active?.mode !== 'solo' ? s.squad : null;
  const fill = (THEMES.find((x) => x.id === s.theme) ?? THEMES[0]).fill;
  const score = arcScore(d, st, arc.days);
  const rank = rankFor(Object.values(s.days).filter((x) => x.done).length);
  const quests = questsFor(n);
  const qDone = s.quests[t] ?? [false, false];
  const okio = useMascot();
  const says = !left
    ? `Day ${n} is ours. See you tomorrow.`
    : okio.mood === 'tired'
      ? `Your streak is at risk. ${left} left, we can still make it.`
      : n === 1
        ? `Day 1. I'm grey for now. Lock in all ${arc.days} days and I light up completely.`
        : `${left} left. I'm right here with you.`;

  return (
    <Screen>
      <TopBar active="today" />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {missed ? (
          <View style={styles.miss}>
            <Label style={{ color: '#9B9B9B' }}>Yesterday</Label>
            <Text style={[type.h2, { color: colors.white }]}>You missed day {n - 1}.</Text>
            <Text style={styles.missText}>
              {arc.strict ? 'One rule above all: miss a task and you restart at day 1. Day 1 is today.' : 'It happens. One missed day does not erase the work. What matters is today.'}
            </Text>
            {!arc.strict && s.freezes > 0 ? <PrimaryButton variant="light" label={`Use a streak freeze (${s.freezes} left)`} onPress={s.useFreeze} /> : null}
            {arc.strict ? <PrimaryButton variant="light" label="Restart at day 1" onPress={s.restartArc} /> : <Pressable onPress={s.keepGoing} style={styles.missGhost}><Text style={styles.missGhostText}>Keep going, reset my streak</Text></Pressable>}
          </View>
        ) : null}

        <View style={styles.okio}>
          <Mascot seed={okio.seed} size={148} mood={okio.mood} color={okio.color} bond={okio.bond} />
          <View style={styles.bubble}>
            <Text style={styles.bubbleText}>{says}</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <Ring progress={p} label={left ? String(left) : '✓'} />
          <View style={{ flex: 1 }}>
            <Text style={type.muted}>{date}</Text>
            <Text style={styles.heroTitle}>{left ? `${left} left to lock in day ${n}` : `Day ${n} locked in`}</Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Pressable style={styles.stat} onPress={() => router.push('/profile')} accessibilityLabel={`Arc Score ${score}`}>
            <Text style={type.label}>Arc Score</Text>
            <Text style={styles.statNum}>{score}</Text>
          </Pressable>
          <Pressable style={[styles.stat, styles.statRow]} onPress={() => router.push('/profile')} accessibilityLabel={`Rank ${rank.name}`}>
            <Mascot seed={okio.seed} size={40} mood={okio.mood} color={okio.color} bond={0} />
            <View style={{ flex: 1 }}>
              <Text style={type.label}>Rank</Text>
              <Text style={styles.statName} numberOfLines={1}>{rank.name}</Text>
            </View>
          </Pressable>
          <Pressable style={styles.stat} onPress={() => router.push('/shop')} accessibilityLabel={`${s.embers} embers, open the shop`}>
            <Text style={type.label}>Embers</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <FlameIcon size={16} />
              <Text style={styles.statNum}>{s.embers}</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.card}>
          <View style={styles.boardTop}>
            <View>
              <Label>
                {arc.name} · {s.active?.mode === 'solo' ? 'Solo' : s.active?.mode === 'duo' ? 'Duo' : 'Squad'}
              </Label>
              <Text style={styles.dayNum}>
                {n}
                <Text style={styles.dayOf}> / {arc.days}</Text>
              </Text>
            </View>
            <Pill>
              <FlameIcon size={15} />
              <Text style={styles.pillText}>{st}</Text>
            </Pill>
          </View>
          <Board total={arc.days} doneIdx={doneIdx} todayIdx={todayIdx} todayDone={d.done} fill={fill} />
          <Pressable onPress={() => router.push({ pathname: '/arc/[id]', params: { id: arc.id } })} style={styles.rulesLink}>
            <Text style={type.muted}>{Math.round((n / arc.days) * 100)}% of the arc</Text>
            <Text style={styles.link}>Rules</Text>
          </Pressable>
        </View>

        <MissionCard text={missionFor(arc, n)} done={d.mission} onPress={() => after(s.toggleMission())} />

        <View>
          <SectionHead title="Side quests" right="+8 embers each" />
          <View style={styles.list}>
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
                style={[styles.quest, i > 0 && styles.sep]}
              >
                <View style={[styles.qBox, qDone[i] && { backgroundColor: colors.fire, borderColor: colors.fire }]}>{qDone[i] ? <CheckIcon size={13} /> : null}</View>
                <Text style={[type.bodyStrong, { flex: 1 }, qDone[i] && { color: colors.muted, textDecorationLine: 'line-through' }]}>{q}</Text>
                {!qDone[i] ? <Text style={styles.qPlus}>+8</Text> : null}
              </Pressable>
            ))}
          </View>
        </View>

        <View>
          <SectionHead title="Daily rules" right={`${d.rules.filter(Boolean).length}/${arc.rules.length}`} />
          <View style={styles.list}>
            {arc.rules.map((r, i) => (
              <View key={r.title} style={i > 0 && styles.sep}>
                <RuleRow title={r.title} detail={r.detail} on={d.rules[i]} next={i === nextRule} onPress={() => after(s.toggleRule(i))} />
              </View>
            ))}
          </View>
        </View>

        <View>
          <SectionHead title="Proof" right={d.proof ? 'Posted' : 'Required'} />
          {d.proof ? (
            <View style={styles.photo}>
              <Image source={{ uri: d.proof }} style={StyleSheet.absoluteFill} accessibilityLabel="Today's proof photo" />
              <View style={styles.photoTag}>
                <Text style={styles.photoTagText}>
                  Day {n} · {d.proofAt ?? ''}
                </Text>
              </View>
              <Pressable onPress={proof} style={styles.retake}>
                <Text style={styles.retakeText}>Retake</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={proof} style={styles.proof} accessibilityRole="button">
              <View style={styles.proofIc}>
                <CameraIcon color={colors.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={type.bodyStrong}>Add today's proof</Text>
                <Text style={type.muted}>A photo from today. Your squad sees it.</Text>
              </View>
            </Pressable>
          )}
        </View>

        {squad ? (
          <Pressable onPress={() => router.replace('/squad')}>
            <SectionHead title={squad.name} right={`${squad.members.filter((m) => m.doneToday).length + (d.done ? 1 : 0)}/${squad.members.length + 1}`} />
            <View style={[styles.card, styles.squadRow]}>
              {squad.members.map((m) => (
                <Avatar key={m.id} name={m.name} on={m.doneToday} />
              ))}
              <Avatar name={s.name} on={d.done} />
              {squad.members.length === 0 ? <Text style={[type.muted, { flex: 1 }]}>Invite your squad</Text> : <View style={{ flex: 1 }} />}
              <ChevronIcon />
            </View>
          </Pressable>
        ) : null}
      </ScrollView>
      <Dock onProof={proof} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 150, gap: 14 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16, marginHorizontal: 4, marginBottom: 2 },
  heroTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 27, letterSpacing: -0.8, color: colors.ink, marginTop: 2 },
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 18 },
  stats: { flexDirection: 'row', gap: 8 },
  okio: { alignItems: 'center', gap: 4, marginTop: -6 },
  bubble: { backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 11, maxWidth: 300 },
  bubbleText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.ink, textAlign: 'center' },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 20, padding: 12, gap: 4 },
  statRow: { flex: 1.4, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statNum: { fontFamily: fonts.num, fontSize: 28, lineHeight: 30, color: colors.ink },
  statName: { fontFamily: fonts.display, fontSize: 15, letterSpacing: -0.3, color: colors.ink },
  quest: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54 },
  qBox: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  qPlus: { fontFamily: fonts.num, fontSize: 15, color: colors.fire },
  boardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 },
  dayNum: { fontFamily: fonts.num, fontSize: 64, lineHeight: 64, letterSpacing: -2, color: colors.ink, marginTop: 6 },
  dayOf: { fontFamily: fonts.medium, fontSize: 17, letterSpacing: 0, color: colors.muted },
  pillText: { fontFamily: fonts.num, fontSize: 17, color: colors.ink },
  rulesLink: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  list: { backgroundColor: colors.card, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 2 },
  sep: { borderTopWidth: 1, borderTopColor: colors.line },
  proof: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: colors.line },
  proofIc: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  photo: { aspectRatio: 4 / 5, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.card },
  photoTag: { position: 'absolute', left: 12, bottom: 12, backgroundColor: 'rgba(10,10,10,0.72)', borderRadius: 17, paddingHorizontal: 12, paddingVertical: 7 },
  photoTagText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  retake: { position: 'absolute', right: 12, bottom: 12, backgroundColor: colors.white, borderRadius: 17, paddingHorizontal: 14, height: 34, justifyContent: 'center' },
  retakeText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  squadRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14 },
  miss: { backgroundColor: colors.ink, borderRadius: 24, padding: 20, gap: 12 },
  missText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: '#BDBDBD' },
  missGhost: { height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: '#3A3A3A', alignItems: 'center', justifyContent: 'center' },
  missGhostText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
});
