import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { FlameIcon } from '@/components/icons';
import { Avatar, Dock, PrimaryButton, Screen, SectionHead, TopBar, tap } from '@/components/ui';
import { arcById } from '@/data/arcs';
import { dayNumber, streak, todayIso } from '@/lib/arc-logic';
import { takeProof } from '@/lib/proof';
import { isPro, useArc } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

export default function SquadScreen() {
  const s = useArc();
  const [nudged, setNudged] = useState<Record<string, true>>({});
  const t = todayIso();

  if (!s.active || s.active.mode === 'solo' || !s.squad) {
    return (
      <Screen>
        <TopBar active="squad" />
        <View style={{ padding: 20 }}>
          <View style={styles.card}>
            <Text style={type.title}>Arcs hit harder together</Text>
            <Text style={[type.muted, { marginVertical: 10, fontSize: 15 }]}>Invite a partner or up to 5 friends. If one misses a day, the squad streak resets.</Text>
            <PrimaryButton
              label="Start a squad"
              onPress={() => (isPro(s.plan) ? router.replace('/arcs') : router.push('/paywall'))}
            />
          </View>
        </View>
      </Screen>
    );
  }

  const arc = arcById(s.active.arcId)!;
  const meDone = s.days[t]?.done ?? false;
  const all = s.squad.members.every((m) => m.doneToday) && meDone;
  const link = `https://arcmode.app/j/${s.squad.code}`;
  const people = [...s.squad.members, { id: 'me', name: `${s.name} (you)`, doneToday: meDone, streak: streak(s.days, s.active.start, t), you: true }];

  const proof = async () => {
    const uri = await takeProof();
    if (uri && s.setProof(uri)) router.push('/celebrate');
  };

  return (
    <Screen>
      <TopBar active="squad" />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, styles.streak]}>
          <View>
            <Text style={type.label}>{s.squad.name}</Text>
            <Text style={styles.big}>{s.squad.streak + (all ? 1 : 0)}</Text>
            <Text style={type.muted}>
              Squad streak · {arc.name} day {dayNumber(arc, s.active.start, t)}
            </Text>
          </View>
          <FlameIcon size={56} />
        </View>

        <View>
          <SectionHead title="Today" right={`${people.filter((p) => p.doneToday).length}/${people.length}`} />
          <View style={styles.list}>
            {people.map((p, i) => (
              <View key={p.id} style={[styles.row, i > 0 && styles.sep]}>
                <Avatar name={p.name} on={p.doneToday} />
                <View style={{ flex: 1 }}>
                  <Text style={type.bodyStrong}>{p.name}</Text>
                  <Text style={type.muted}>{p.streak} day streak</Text>
                </View>
                {p.doneToday ? (
                  <Text style={styles.ok}>Done</Text>
                ) : 'you' in p ? (
                  <Pressable onPress={() => router.replace('/')} style={styles.nudge}>
                    <Text style={styles.nudgeText}>Finish</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    disabled={!!nudged[p.id]}
                    onPress={() => {
                      tap();
                      setNudged((x) => ({ ...x, [p.id]: true }));
                    }}
                    style={[styles.nudge, nudged[p.id] && { backgroundColor: colors.card }]}
                  >
                    <Text style={[styles.nudgeText, nudged[p.id] && { color: colors.muted }]}>{nudged[p.id] ? 'Sent' : 'Nudge'}</Text>
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        </View>

        <View>
          <SectionHead title="Guest passes" right={`${Math.max(0, 6 - people.length)} left`} />
          <View style={styles.pass}>
            <Text style={styles.passTitle}>Gift 14 days of Pro</Text>
            <Text style={[type.muted, { color: colors.faint }]}>Friends who join with your pass get every arc free for 14 days. You get 100 embers when they lock in day 1.</Text>
          </View>
          <View style={styles.link}>
            <Text style={styles.linkText} numberOfLines={1}>
              arcmode.app/j/{s.squad.code}
            </Text>
            <Pressable
              onPress={() => {
                tap();
                void Clipboard.setStringAsync(link);
                void Share.share({ message: `I'm doing ${arc.name} on ArcMode. Here's a guest pass: 14 days of Pro, free. Join my squad: ${link}` }).catch(() => {});
              }}
              style={styles.linkBtn}
            >
              <Text style={styles.linkBtnText}>Send pass</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <Dock onProof={proof} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pass: { backgroundColor: colors.ink, borderRadius: 24, padding: 18, gap: 6, marginBottom: 8 },
  passTitle: { fontFamily: fonts.displayHeavy, fontSize: 22, letterSpacing: -0.6, color: colors.white },
  body: { paddingHorizontal: 20, paddingBottom: 150, gap: 18 },
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 18 },
  streak: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  big: { fontFamily: fonts.num, fontSize: 84, lineHeight: 84, letterSpacing: -2, color: colors.ink, marginVertical: 6 },
  list: { backgroundColor: colors.card, borderRadius: 24, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 },
  sep: { borderTopWidth: 1, borderTopColor: colors.line },
  ok: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted },
  nudge: { height: 36, paddingHorizontal: 15, borderRadius: 18, backgroundColor: colors.ink, justifyContent: 'center' },
  nudgeText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.white },
  link: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, borderRadius: 24, padding: 6, paddingLeft: 16 },
  linkText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  linkBtn: { height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: colors.ink, justifyContent: 'center' },
  linkBtnText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
});
