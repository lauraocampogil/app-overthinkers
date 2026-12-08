import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MantraPicker, OkioGradient } from '@/components/goal';
import { Mascot } from '@/components/Mascot';
import { Chip, fieldStyle, tap } from '@/components/ui';
import { activeGoals, DISCLAIMER, METHODS, REMINDER_TIMES, SLOT_TIME, SLOTS } from '@/data/manifest';
import { todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { askPermission } from '@/lib/notifications';
import { pickAvatar } from '@/lib/proof';
import { cycleDay } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, gutter, okio, type } from '@/theme';

const PLAN_LABEL = { free: 'Free', monthly: 'Pro · monthly', yearly: 'Pro · yearly', founder: 'Founder' } as const;

/** You: your Okio, your mantra, how affirmations sound, your method, reminders and plan. */
export default function You() {
  const s = useOkio();
  const m = useMascot();
  const pro = isPro(s.plan);
  const [editMantra, setEditMantra] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const day = cycleDay(s.cycleStart, todayIso());
  const onCount = SLOTS.filter((x) => s.reminders[x].on).length;

  const photo = async () => {
    tap();
    const uri = await pickAvatar('library');
    if (uri) s.setAvatar(uri);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Pressable accessibilityRole="button" accessibilityLabel="Change your photo" onPress={photo}>
            {s.avatar ? <Image source={{ uri: s.avatar }} style={styles.avatar} /> : <View style={[styles.avatar, styles.avatarEmpty]}><Text style={styles.initial}>{(s.name || 'Y')[0].toUpperCase()}</Text></View>}
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{s.name || 'You'}</Text>
            <Text style={type.muted}>Day {day} of 30 · {activeGoals(s.goals).length} goals</Text>
          </View>
        </View>

        <OkioGradient style={styles.okio}>
          <Mascot seed={m.seed} size={120} mood={m.mood} color={m.color} bond={m.bond} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.okioLabel}>YOUR OKIO</Text>
            <Text style={styles.okioText}>{Math.round(m.earned * 100)}% coloured</Text>
            <Text style={styles.okioSub}>One more colour every day you show up. Achieved goals make it sparkle.</Text>
          </View>
        </OkioGradient>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.h2}>Mantra</Text>
            <Pressable onPress={() => { tap(); setEditMantra(!editMantra); }} hitSlop={8}><Text style={styles.link}>{editMantra ? 'Done' : 'Change'}</Text></Pressable>
          </View>
          {editMantra ? <MantraPicker area={activeGoals(s.goals)[0]?.area} value={s.mantra} onChange={s.setMantra} /> : <Text style={styles.mantra}>{s.mantra || 'No mantra yet'}</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Your future self</Text>
          <Text style={[type.muted, { marginTop: -4 }]}>Signs your morning notes.</Text>
          <TextInput value={s.futureName} onChangeText={s.setFutureName} placeholder={`Future ${s.name || 'me'}`} placeholderTextColor={colors.faint} style={fieldStyle} />
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>How affirmations sound</Text>
          <View style={styles.seg}>
            {[false, true].map((b) => (
              <Pressable key={String(b)} accessibilityRole="tab" accessibilityState={{ selected: s.bold === b }} onPress={() => { tap(); s.setBold(b); }} style={[styles.segBtn, s.bold === b && styles.segOn]}>
                <Text style={[styles.segText, s.bold === b && { color: colors.ink }]}>{b ? 'Bold' : 'Believable'}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[type.muted, { fontSize: 14 }]}>{s.bold ? '"I am…" for big-energy days. New suggestions will be bold.' : '"I\'m becoming…" feels true even on hard days, so it keeps working.'}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Morning method</Text>
          {METHODS.map((x) => {
            const locked = x.pro && !pro;
            const on = s.method === x.id;
            return (
              <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { tap(); if (locked) router.push({ pathname: '/paywall', params: { from: 'method' } }); else s.setMethod(x.id); }} style={[styles.method, on && { borderColor: colors.ink }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={type.bodyStrong}>{x.name}</Text>
                  <Text style={[type.muted, { fontSize: 14 }]}>{x.blurb}</Text>
                </View>
                {locked ? <Text style={styles.pro}>PRO</Text> : <View style={[styles.radio, on && { borderColor: okio.blue, borderWidth: 7 }]} />}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Reminders</Text>
          <Text style={[type.muted, { marginTop: -4 }]}>With your mantra, goal or today's move. Never guilt.</Text>
          {SLOTS.map((slot) => {
            const r = s.reminders[slot];
            return (
              <View key={slot} style={styles.remind}>
                <Pressable style={{ flexDirection: 'row', alignItems: 'center' }} onPress={() => r.on && setOpen(open === slot ? null : slot)}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.bodyStrong}>{SLOT_TIME[slot]}</Text>
                    <Text style={[type.muted, { fontSize: 14 }]}>{r.on ? `${r.time} · tap to change` : 'Off'}</Text>
                  </View>
                  <Switch
                    value={r.on}
                    trackColor={{ true: okio.blue, false: colors.line }}
                    onValueChange={async (on) => {
                      // Free: one reminder a day. Pro: up to three.
                      if (on && onCount >= 1 && !pro) return router.push({ pathname: '/paywall', params: { from: 'reminders' } });
                      if (on) await askPermission();
                      s.setReminders({ ...s.reminders, [slot]: { ...r, on } });
                    }}
                  />
                </Pressable>
                {open === slot && r.on ? (
                  <View style={[styles.wrap, { marginTop: 12 }]}>
                    {REMINDER_TIMES[slot].map((t) => (
                      <Chip key={t} label={t} on={r.time === t} onPress={() => s.setReminders({ ...s.reminders, [slot]: { on: true, time: t } })} />
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <Pressable accessibilityRole="button" onPress={() => { tap(); if (!pro) router.push({ pathname: '/paywall', params: { from: 'goals' } }); }} style={styles.planCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[type.label, { color: colors.faint }]}>Plan</Text>
            <Text style={styles.planText}>{PLAN_LABEL[s.plan]}</Text>
          </View>
          {!pro ? <OkioGradient style={styles.planBtn}><Text style={styles.planBtnText}>Try Pro free</Text></OkioGradient> : null}
        </Pressable>

        <Text style={[type.muted, { fontSize: 13, lineHeight: 18 }]}>{DISCLAIMER}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            Alert.alert('Start over?', 'This deletes your goals, journal and Okio from this phone.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete everything', style: 'destructive', onPress: () => { s.reset(); router.replace('/onboarding'); } },
            ])
          }
        >
          <Text style={[type.bodyStrong, { color: colors.danger }]}>Start over</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 32 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  avatarEmpty: { backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.semibold, fontSize: 26, color: colors.ink },
  name: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 32, letterSpacing: -1, color: colors.ink },
  okio: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 28, padding: 16 },
  okioLabel: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.2, color: 'rgba(255,255,255,0.8)' },
  okioText: { fontFamily: fonts.semibold, fontSize: 22, letterSpacing: -0.6, color: colors.white },
  okioSub: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.9)' },
  section: { gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h2: { fontFamily: fonts.semibold, fontSize: 22, letterSpacing: -0.7, color: colors.ink },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: okio.blue },
  mantra: { fontFamily: fonts.semibold, fontSize: 22, letterSpacing: -0.6, color: okio.deep, backgroundColor: okio.mist, padding: 18, borderRadius: 20, overflow: 'hidden' },
  seg: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 22, padding: 4 },
  segBtn: { flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.white, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, borderWidth: 1.5, borderColor: colors.line },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.faint },
  pro: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.4, color: colors.white, backgroundColor: okio.violet, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  remind: { padding: 16, borderRadius: 20, backgroundColor: colors.card },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  planCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, padding: 20, backgroundColor: colors.ink },
  planText: { fontFamily: fonts.semibold, fontSize: 20, color: colors.white },
  planBtn: { height: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center' },
  planBtnText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
});
