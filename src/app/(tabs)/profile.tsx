import { router } from 'expo-router';
import { ActionSheetIOS, Alert, Platform } from 'react-native';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Mascot } from '@/components/Mascot';
import { useMascot } from '@/lib/mascot';
import { ChevronIcon, FlameIcon } from '@/components/icons';
import { CameraIcon } from '@/components/icons';
import { Avatar, Screen, SectionHead, tap } from '@/components/ui';
import { useAccent } from '@/lib/accent';
import { pickAvatar } from '@/lib/proof';
import { arcById } from '@/data/arcs';
import { addDays, daysBetween, parse, streak, todayIso } from '@/lib/arc-logic';
import { GEMS, THEMES, rankFor } from '@/lib/progression';
import { isPro, useArc } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

function Row({ title, sub, onPress }: { title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.row} accessibilityRole="button">
      <View style={{ flex: 1 }}>
        <Text style={type.bodyStrong}>{title}</Text>
        <Text style={type.muted}>{sub}</Text>
      </View>
      <ChevronIcon />
    </Pressable>
  );
}

export default function Profile() {
  const s = useArc();
  const t = todayIso();
  const arc = s.active ? arcById(s.active.arcId) : undefined;
  const st = s.active ? streak(s.days, s.active.start, t) : 0;
  const locked = Object.values(s.days).filter((d) => d.done).length;
  const rank = rankFor(locked);
  const okio = useMascot();
  const accent = useAccent();
  const changePhoto = () => {
    tap();
    const run = async (from: 'camera' | 'library') => {
      const uri = await pickAvatar(from);
      if (uri) s.setAvatar(uri);
    };
    const options = ['Take a photo', 'Choose from library', ...(s.avatar ? ['Remove photo'] : []), 'Cancel'];
    const pick = (i: number) => (i === 0 ? run('camera') : i === 1 ? run('library') : options[i] === 'Remove photo' ? s.setAvatar(null) : undefined);
    if (Platform.OS === 'ios') ActionSheetIOS.showActionSheetWithOptions({ options, cancelButtonIndex: options.length - 1, destructiveButtonIndex: s.avatar ? 2 : undefined }, pick);
    else if (Platform.OS === 'web') void run('library');
    else Alert.alert('Profile photo', undefined, options.slice(0, -1).map((text, i) => ({ text, onPress: () => pick(i) })).concat([{ text: 'Cancel', onPress: () => undefined }]));
  };
  const fill = (THEMES.find((x) => x.id === s.theme) ?? THEMES[0]).fill;
  const shown = arc && s.active ? Math.max(15, Math.ceil((daysBetween(s.active.start, t) + 1) / 5) * 5) : 0;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.me}>
          <Pressable onPress={changePhoto} accessibilityRole="button" accessibilityLabel="Change profile photo" style={styles.avWrap}>
            {s.avatar ? <Image source={{ uri: s.avatar }} style={styles.avImg} /> : <Avatar name={s.name || 'You'} size={72} />}
            <View style={[styles.avBadge, { backgroundColor: accent.accent }]}>
              <CameraIcon size={14} />
            </View>
          </Pressable>
          <View>
            <Text style={type.title}>{s.name || 'You'}</Text>
            <Text style={type.muted}>{isPro(s.plan) ? `Okio Pro · ${s.plan}` : 'Free plan'}</Text>
          </View>
        </View>

        <Pressable style={styles.rank} onPress={() => router.push('/shop')} accessibilityLabel={`Rank ${rank.name}`}>
          <Mascot seed={okio.seed} size={96} mood={okio.mood} color={okio.color} bond={okio.bond} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={type.label}>Rank {rank.index + 1} of 7</Text>
            <Text style={styles.rankName}>{rank.name}</Text>
            <View style={styles.bar}>
              <View style={[styles.barFill, { width: `${Math.round(rank.progress * 100)}%`, backgroundColor: accent.accent }]} />
            </View>
            <Text style={type.muted}>{rank.next ? `${rank.toNext} locked day${rank.toNext === 1 ? '' : 's'} to ${rank.next}` : 'Top rank. Legendary.'}</Text>
            {okio.arcDays && okio.arcLocked < okio.arcDays ? (
              <Text style={[type.muted, { fontSize: 13 }]}>Okio is {Math.round(okio.earned * 100)}% lit. Fully lit on day {okio.arcDays}.</Text>
            ) : null}
          </View>
        </Pressable>

        <View style={styles.stats}>
          {[
            [st, 'Current streak'],
            [locked, 'Days locked in'],
            [s.history.length, 'Arcs finished'],
          ].map(([v, l]) => (
            <View key={String(l)} style={styles.stat}>
              <Text style={styles.statNum}>{v}</Text>
              <Text style={type.muted}>{l}</Text>
            </View>
          ))}
        </View>

        {arc && s.active ? (
          <View>
            <SectionHead title="Your arc album" right={`${Object.values(s.days).filter((d) => d.proof).length}/${arc.days} photos`} />
            <View style={styles.album}>
              {Array.from({ length: Math.min(shown, arc.days) }, (_, i) => {
                const d = s.days[addDays(s.active!.start, i)];
                return (
                  <View key={i} style={styles.albumCellWrap}>
                    <View style={[styles.albumCell, d?.done && !d.proof && { backgroundColor: colors.cardDeep }]}>
                      {d?.proof ? <Image source={{ uri: d.proof }} style={StyleSheet.absoluteFill} accessibilityLabel={`Day ${i + 1} proof`} /> : null}
                      <Text style={[styles.albumNum, d?.proof && { color: colors.white }]}>{i + 1}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
            <Text style={[type.muted, { marginTop: 8, marginHorizontal: 4, fontSize: 13 }]}>Every proof lands here, from day 1 to day {arc.days}.</Text>
          </View>
        ) : null}

        {arc ? (
          <View>
            <SectionHead title="Gems" right={`${GEMS.filter((g) => s.gems.includes(`${arc.id}:${g.name}`)).length}/${GEMS.filter((g) => g.day <= arc.days).length}`} />
            <View style={styles.gems}>
              {GEMS.filter((g) => g.day <= arc.days).map((g) => {
                const got = s.gems.includes(`${arc.id}:${g.name}`);
                return (
                  <View key={g.name} style={styles.gemCell} accessibilityLabel={`${g.name} gem, day ${g.day}${got ? ', collected' : ', locked'}`}>
                    <View style={[styles.gem, got ? { backgroundColor: colors.ink } : null]}>
                      <View style={[styles.gemCore, { backgroundColor: got ? colors.fire : colors.cardDeep }]} />
                    </View>
                    <Text style={[styles.gemName, !got && { color: colors.faint }]}>{g.name}</Text>
                    <Text style={styles.gemDay}>Day {g.day}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        <View>
          <SectionHead title="Badges" right={String(s.badges.length)} />
          <View style={styles.badges}>
            {s.badges.length ? (
              s.badges.map((b) => (
                <View key={b} style={styles.badge}>
                  <FlameIcon size={13} />
                  <Text style={styles.badgeText}>{b}</Text>
                </View>
              ))
            ) : (
              <Text style={type.muted}>Lock in a day to earn one.</Text>
            )}
            {s.freezes ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {s.freezes} streak freeze{s.freezes > 1 ? 's' : ''}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {s.history.length ? (
          <View>
            <SectionHead title="History" />
            <View style={styles.list}>
              {s.history.map((h, i) => (
                <View key={`${h.arcId}-${h.end}`} style={[styles.row, i > 0 && styles.sep]}>
                  <Text style={type.bodyStrong}>{arcById(h.arcId)?.name}</Text>
                  <Text style={type.muted}>{parse(h.end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View>
          <SectionHead title="Settings" />
          <View style={styles.list}>
            <Row title="Shop" sub={`${s.embers} embers · themes and streak freezes`} onPress={() => router.push('/shop')} />
            <View style={styles.sep} />
            <Row title="Notifications" sub="When and how Okio nudges you" onPress={() => router.push('/notifications')} />
            <View style={styles.sep} />
            <Row title="Okio Pro" sub={isPro(s.plan) ? 'Active' : 'Unlock every arc and squads'} onPress={() => router.push('/paywall')} />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 128, gap: 24 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avWrap: { width: 72, height: 72 },
  avImg: { width: 72, height: 72, borderRadius: 36 },
  avBadge: { position: 'absolute', right: -2, bottom: -2, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.bg },
  stats: { flexDirection: 'row', gap: 8 },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: colors.card, borderRadius: 24, padding: 18 },
  rankName: { fontFamily: fonts.displayHeavy, fontSize: 26, letterSpacing: -0.8, color: colors.ink },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.cardDeep, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  gems: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.card, borderRadius: 24, padding: 10 },
  gemCell: { width: '25%', alignItems: 'center', paddingVertical: 10, gap: 2 },
  gem: { width: 44, height: 44, borderRadius: 12, transform: [{ rotate: '45deg' }], backgroundColor: colors.cardDeep, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  gemCore: { width: 14, height: 14, borderRadius: 4 },
  gemName: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  gemDay: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 20, padding: 14 },
  statNum: { fontFamily: fonts.num, fontSize: 34, lineHeight: 36, color: colors.ink },
  album: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 },
  albumCellWrap: { width: '20%', padding: 3 },
  albumCell: { aspectRatio: 3 / 4, borderRadius: 10, backgroundColor: colors.card, overflow: 'hidden', justifyContent: 'flex-end', padding: 5 },
  albumNum: { fontFamily: fonts.semibold, fontSize: 10, color: colors.faint },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: colors.card },
  badgeText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  list: { backgroundColor: colors.card, borderRadius: 24, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 62 },
  sep: { borderTopWidth: 1, borderTopColor: colors.line },
});
