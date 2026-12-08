import { router } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import { useEffect, useMemo } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { BlobBlock } from '@/components/blob';
import { Glow } from '@/components/goal';
import { Mascot } from '@/components/Mascot';
import { PrimaryButton, tap } from '@/components/ui';
import { CYCLE_DAYS } from '@/data/manifest';
import { todayIso } from '@/lib/dates';
import { sendCalm } from '@/lib/calm';
import { useMascot } from '@/lib/mascot';
import { cycleDay, fullDay, lockedInCycle, streak } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, fs, okio as brand, radius, type } from '@/theme';

const H = Dimensions.get('window').height;

function Sparkle({ i, tone }: { i: number; tone: string }) {
  const y = useSharedValue(-20);
  const r = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay((i % 7) * 60, withTiming(H * 0.7, { duration: 1600, easing: Easing.out(Easing.quad) }));
    r.value = withDelay((i % 7) * 60, withTiming(540, { duration: 1600 }));
  }, [i, r, y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${r.value}deg` }], opacity: 1 - y.value / (H * 0.75) }));
  return <Animated.View style={[styles.piece, { left: `${(i * 37) % 100}%`, backgroundColor: tone }, st]} />;
}

/** The day counts. A full day (all three rituals) makes Okio sparkle. */
export default function Celebrate() {
  const s = useOkio();
  const okio = useMascot();
  const t = todayIso();
  const e = s.entries[t] ?? {};
  const counts = !!e.done;
  const full = fullDay(e, s.method);
  const day = cycleDay(s.cycleStart, t);
  const locked = lockedInCycle(s.entries, s.cycleStart);
  const run = streak(s.entries, t);
  // Offer Pro once, after a 3-day streak: a habit worth protecting exists by then (not on day 1).
  const offerPro = !s.paywallSeen && !isPro(s.plan) && run >= 3;
  const tones = [brand.sky, brand.blue, brand.violet, brand.pink];
  const pieces = useMemo(() => Array.from({ length: full ? 34 : 18 }, (_, i) => i), [full]);

  useEffect(() => {
    if (offerPro) s.markPaywallSeen();
    // Ask for a rating at a proud moment (day 3 and day 7), never after a miss.
    if (locked !== 3 && locked !== 7) return;
    const timer = setTimeout(async () => {
      if (await StoreReview.hasAction().catch(() => false)) StoreReview.requestReview().catch(() => {});
    }, 2500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.wrap}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {pieces.map((i) => <Sparkle key={i} i={i} tone={tones[i % 4]} />)}
      </View>
      <View style={{ alignItems: 'center' }}>
        <Glow size={240}>
          <Mascot seed={okio.seed} size={150} mood="happy" color={okio.color} bond={okio.bond} />
        </Glow>
      </View>
      <Text style={[type.label, { textAlign: 'center' }]}>Day {day} of {CYCLE_DAYS}</Text>
      <Text style={[type.title, { textAlign: 'center' }]}>{full ? 'A full day. Okio is glowing.' : counts ? 'Today counts.' : 'Saved.'}</Text>
      <Text style={[type.muted, { textAlign: 'center', fontSize: fs.body }]}>
        {full ? 'You manifested it, made a move and closed the day. That is how it becomes real.' : `Okio got a little more colour. ${locked} of ${CYCLE_DAYS} days so far.`}
      </Text>
      <View style={styles.stats}>
        <BlobBlock color={brand.violet} pattern="stars" seed={8} style={[styles.stat, { backgroundColor: 'transparent' }]}>
          <Text style={[styles.statNum, { color: colors.ink }]}>{run}</Text>
          <Text style={[type.label, { color: colors.ink }]}>days in a row</Text>
        </BlobBlock>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{Math.round((locked / CYCLE_DAYS) * 100)}%</Text>
          <Text style={type.label}>Okio's colour</Text>
        </View>
      </View>

      <View style={{ gap: 8, marginTop: 'auto' }}>
        {offerPro ? (
          <>
            <PrimaryButton label="Protect your streak, try Pro free" onPress={() => { tap(); router.replace({ pathname: '/paywall', params: { from: 'streak' } }); }} />
            <PrimaryButton variant="ghost" label="Not now" onPress={() => router.back()} />
          </>
        ) : (
          <>
            <PrimaryButton label="Back to today" onPress={() => router.back()} />
            <PrimaryButton variant="ghost" label="Send a calm breath to a friend" onPress={() => { tap(); void sendCalm(useOkio.getState().name); }} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 24, paddingTop: 32, paddingBottom: 40, gap: 8, overflow: 'hidden' },
  piece: { position: 'absolute', top: 0, width: 8, height: 8, borderRadius: radius.pill },
  stats: { flexDirection: 'row', gap: 12, marginTop: 16 },
  stat: { flex: 1, borderRadius: radius.lg, padding: 16, gap: 4, backgroundColor: colors.card },
  statNum: { fontFamily: fonts.num, fontSize: fs.title, letterSpacing: -0.9, color: colors.ink },
});
