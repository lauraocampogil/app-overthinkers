import { router } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import { useEffect, useMemo } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Mascot } from '@/components/Mascot';
import { PrimaryButton, tap } from '@/components/ui';
import { useT } from '@/i18n';
import { sendCalm } from '@/lib/calm';
import { todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { streak } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fs, okio as brand, radius, type } from '@/theme';

const H = Dimensions.get('window').height;

function Sparkle({ i, tone }: { i: number; tone: string }) {
  const y = useSharedValue(-20);
  useEffect(() => {
    y.value = withDelay((i % 7) * 80, withTiming(H * 0.6, { duration: 2200, easing: Easing.out(Easing.quad) }));
  }, [i, y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: 1 - y.value / (H * 0.65) }));
  return <Animated.View style={[styles.piece, { left: `${(i * 37) % 100}%`, backgroundColor: tone }, st]} />;
}

/** The page is done: a calm moment, not a party. Offers Pro once after 3 days in a row. */
export default function Celebrate() {
  const t = useT();
  const s = useOkio();
  const m = useMascot();
  const run = streak(s.entries, todayIso());
  const offerPro = !s.paywallSeen && !isPro(s.plan) && run >= 3;
  const tones = [brand.sky, brand.violet, brand.lilac, brand.pink];
  const pieces = useMemo(() => Array.from({ length: 16 }, (_, i) => i), []);

  useEffect(() => {
    if (offerPro) s.markPaywallSeen();
    // Ask for a rating at a proud moment (day 3 and day 7), never after a miss.
    if (m.days !== 3 && m.days !== 7) return;
    const id = setTimeout(async () => {
      if (await StoreReview.hasAction().catch(() => false)) StoreReview.requestReview().catch(() => {});
    }, 2500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.wrap}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {pieces.map((i) => <Sparkle key={i} i={i} tone={tones[i % 4]} />)}
      </View>
      <Animated.View entering={FadeIn.duration(800)} style={{ alignItems: 'center', gap: 16, marginTop: 48 }}>
        <Mascot seed={m.seed} size={170} mood="happy" color={m.color} bond={m.bond} />
        <Text style={[type.title, { textAlign: 'center' }]}>{t('cel.title')}</Text>
        <Text style={[type.muted, { textAlign: 'center', fontSize: fs.body }]}>{m.days <= 1 ? t('cel.first') : t('cel.days', { n: m.days })}</Text>
      </Animated.View>

      <View style={{ gap: 8, marginTop: 'auto' }}>
        {offerPro ? (
          <>
            <PrimaryButton label={t('cel.pro')} onPress={() => { tap(); router.replace({ pathname: '/paywall', params: { from: 'streak' } }); }} />
            <PrimaryButton variant="ghost" label={t('cel.notNow')} onPress={() => router.back()} />
          </>
        ) : (
          <>
            <PrimaryButton label={t('cel.back')} onPress={() => router.back()} />
            <PrimaryButton variant="ghost" label={t('cel.calm')} onPress={() => { tap(); void sendCalm(s.name); }} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 24, paddingTop: 32, paddingBottom: 40, overflow: 'hidden' },
  piece: { position: 'absolute', top: 0, width: 8, height: 8, borderRadius: radius.pill },
});
