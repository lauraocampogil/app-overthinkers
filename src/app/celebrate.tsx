import { router } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import { useEffect, useMemo } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { FlameIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { useMascot } from '@/lib/mascot';
import { PrimaryButton, tap } from '@/components/ui';
import { arcById } from '@/data/arcs';
import { dayNumber, todayIso } from '@/lib/arc-logic';
import { useArc } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

const H = Dimensions.get('window').height;
const PIECES = 26;
const TONES = [colors.ink, '#6E6E6E', colors.fire, '#A8A8A8'];

function Piece({ i }: { i: number }) {
  const y = useSharedValue(-20);
  const r = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay((i % 7) * 60, withTiming(H * 0.7, { duration: 1500, easing: Easing.out(Easing.quad) }));
    r.value = withDelay((i % 7) * 60, withTiming(540, { duration: 1500 }));
  }, [i, r, y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }], opacity: 1 - y.value / (H * 0.75) }));
  return <Animated.View style={[styles.piece, { left: `${(i * 37) % 100}%`, backgroundColor: TONES[i % 4] }, st]} />;
}

/** After a day locks in: the number, a surprise reward (never the same twice in a row), and where to go next. */
export default function Celebrate() {
  const s = useArc();
  const t = todayIso();
  const arc = s.active ? arcById(s.active.arcId) : undefined;
  const okio = useMascot();
  const pieces = useMemo(() => Array.from({ length: PIECES }, (_, i) => i), []);
  const n = arc && s.active ? dayNumber(arc, s.active.start, t) : 0;
  // Ask for a rating at the moment of pride (day 3 and day 7), never after a failure.
  useEffect(() => {
    if (n !== 3 && n !== 7) return;
    const timer = setTimeout(async () => {
      if (await StoreReview.hasAction().catch(() => false)) StoreReview.requestReview().catch(() => {});
    }, 2500);
    return () => clearTimeout(timer);
  }, [n]);
  if (!arc || !s.active) return null;
  const last = n >= arc.days;
  const r = s.lastReward;
  const reward =
    r?.kind === 'badge'
      ? ['Badge unlocked', r.badge, 'A surprise for locking in today.']
      : r?.kind === 'freeze'
        ? ['Streak freeze earned', '+1 freeze', 'Covers one missed day in a soft arc.']
        : r?.kind === 'squad'
          ? ['Squad reacted', `${r.from} sent a flame`, 'Your proof just landed in the feed.']
          : ['On the board', `${r?.kind === 'progress' ? r.percent : Math.round((n / arc.days) * 100)}% of ${arc.name}`, `${arc.days - n} days to go.`];
  const pending = s.active.mode !== 'solo' ? s.squad?.members.filter((m) => !m.doneToday) ?? [] : [];

  return (
    <View style={styles.wrap}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {pieces.map((i) => (
          <Piece key={i} i={i} />
        ))}
      </View>
      <Text style={[type.label, { textAlign: 'center' }]}>{arc.name}</Text>
      <Mascot seed={okio.seed} size={150} mood="happy" color={okio.color} bond={okio.bond} />
      <Text style={styles.num}>{n}</Text>
      <Text style={[type.hero, { textAlign: 'center' }]}>{last ? 'Arc complete.' : 'Day locked in.'}</Text>
      <Text style={[type.muted, { textAlign: 'center', fontSize: 16 }]}>{last ? 'You did every single day.' : 'See you tomorrow.'}</Text>

      <View style={styles.reward}>
        <View style={styles.rewardIc}>
          <FlameIcon size={24} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.muted}>{reward[0]}</Text>
          <Text style={[type.bodyStrong, { fontFamily: fonts.semibold }]}>{reward[1]}</Text>
          <Text style={type.muted}>{reward[2]}</Text>
        </View>
      </View>

      <View style={styles.earned}>
        {s.lastGem ? (
          <View style={styles.earnCell} accessibilityLabel={`New gem: ${s.lastGem}`}>
            <View style={styles.gem}><View style={styles.gemCore} /></View>
            <View>
              <Text style={type.muted}>New gem</Text>
              <Text style={type.bodyStrong}>{s.lastGem}</Text>
            </View>
          </View>
        ) : null}
        <Pressable style={styles.earnCell} onPress={() => router.replace('/shop')} accessibilityLabel={`${s.embers} embers, open the shop`}>
          <FlameIcon size={22} />
          <View>
            <Text style={type.muted}>Embers</Text>
            <Text style={type.bodyStrong}>{s.embers} · spend in shop</Text>
          </View>
        </Pressable>
      </View>

      <View style={{ gap: 8, marginTop: 6 }}>
        {last ? <PrimaryButton label="Pick your next arc" onPress={() => router.replace('/arcs')} /> : null}
        {pending[0] ? (
          <PrimaryButton
            label={`Nudge ${pending[0].name}, the squad needs them`}
            onPress={() => {
              tap();
              router.back();
            }}
          />
        ) : null}
        <PrimaryButton variant="ghost" label="See your squad" onPress={() => router.replace('/squad')} />
        <Pressable onPress={() => router.back()} style={{ alignItems: 'center', paddingVertical: 10 }}>
          <Text style={type.muted}>Tomorrow's mission unlocks at 7:00</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 24, paddingTop: 36, gap: 6, overflow: 'hidden' },
  piece: { position: 'absolute', top: 0, width: 7, height: 12, borderRadius: 2 },
  num: { fontFamily: fonts.num, fontSize: 88, lineHeight: 90, letterSpacing: -3, color: colors.ink, textAlign: 'center' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 24, padding: 16, marginTop: 16 },
  earned: { flexDirection: 'row', gap: 8, marginTop: 8 },
  earnCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 20, padding: 14 },
  gem: { width: 26, height: 26, borderRadius: 7, transform: [{ rotate: '45deg' }], backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', margin: 4 },
  gemCore: { width: 9, height: 9, borderRadius: 3, backgroundColor: colors.fire },
  rewardIc: { width: 50, height: 50, borderRadius: 15, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
