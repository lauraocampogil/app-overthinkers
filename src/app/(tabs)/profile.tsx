import { TimePicker } from '@/components/TimePicker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MantraPicker } from '@/components/goal';
import { BlobBlock } from '@/components/blob';
import { Mascot } from '@/components/Mascot';
import { Ambient, Chip, fieldStyle, tap } from '@/components/ui';
import { activeGoals, DISCLAIMER, METHODS, SLOT_TIME, SLOTS } from '@/data/manifest';
import { todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { askPermission } from '@/lib/notifications';
import { pickAvatar } from '@/lib/proof';
import { cycleDay, signs } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, onGradient, radius, type } from '@/theme';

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
      <Ambient />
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

        {/* Your records: Okio stands on top (nothing behind it), stacked blob blocks with big numbers. */}
        <View>
          <View style={{ alignItems: 'flex-end', marginBottom: -12, zIndex: 9 }}>
            <Mascot seed={m.seed} size={110} mood={m.mood} color={Math.max(0.5, m.color)} bond={m.bond} />
          </View>
          {[
            { n: m.locked, label: 'Days you showed up', bg: okio.role.you },
            { n: signs(s.entries).length, label: 'Signs you got closer', bg: okio.role.close },
            { n: s.goals.filter((g) => g.achievedAt).length, label: 'Goals achieved', bg: okio.role.act },
            { n: Math.round(m.earned * 100), label: 'Okio’s colour, %', bg: okio.role.manifest },
          ].map((r, i) => (
            <BlobBlock key={r.label} color={r.bg} seed={i * 3 + 2} style={[styles.record, { marginTop: i ? -16 : 0, zIndex: i }]}>
              <Text style={styles.recordNum}>{r.n}</Text>
              <Text style={styles.recordLabel}>{r.label}</Text>
            </BlobBlock>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.h2}>Mantra</Text>
            <Pressable onPress={() => { tap(); setEditMantra(!editMantra); }} hitSlop={8}><Text style={styles.link}>{editMantra ? 'Done' : 'Change'}</Text></Pressable>
          </View>
          {editMantra ? <MantraPicker area={activeGoals(s.goals)[0]?.area} value={s.mantra} onChange={s.setMantra} /> : <Text style={styles.mantra}>{s.mantra || 'No mantra yet'}</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Your future self</Text>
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
                  <Text style={[type.muted, { fontSize: fs.small }]}>{x.blurb}</Text>
                </View>
                {locked ? <Text style={styles.pro}>PRO</Text> : <View style={[styles.radio, on && { borderColor: colors.ink, borderWidth: 7 }]} />}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Journal</Text>
          <Text style={[type.muted, { marginTop: -8 }]}>When do you want your guided page?</Text>
          <View style={styles.wrap}>
            {(['morning', 'evening', 'both'] as const).map((w) => (
              <Chip key={w} label={w === 'both' ? 'Both' : w === 'morning' ? 'Morning' : 'Evening'} on={s.journalTime === w} onPress={async () => {
                s.setJournalTime(w);
                // The reminder follows the choice, so the page shows up at the right moment.
                const r = { ...s.reminders };
                if (w !== 'evening') r.morning = { ...r.morning, on: true };
                if (w !== 'morning' && (pro || w === 'evening')) r.evening = { ...r.evening, on: true };
                if (w === 'evening' && !pro) r.morning = { ...r.morning, on: false };
                await askPermission();
                s.setReminders(r);
              }} />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>Reminders</Text>
          {SLOTS.map((slot) => {
            const r = s.reminders[slot];
            return (
              <View key={slot} style={styles.remind}>
                <Pressable style={{ flexDirection: 'row', alignItems: 'center' }} onPress={() => r.on && setOpen(open === slot ? null : slot)}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.bodyStrong}>{SLOT_TIME[slot]}</Text>
                    <Text style={[type.muted, { fontSize: fs.small }]}>{r.on ? `${r.time} · tap to change` : 'Off'}</Text>
                  </View>
                  <Switch
                    value={r.on}
                    trackColor={{ true: colors.ink, false: colors.line }}
                    onValueChange={async (on) => {
                      // Free: one reminder a day. Pro: up to three.
                      if (on && onCount >= 1 && !pro) return router.push({ pathname: '/paywall', params: { from: 'reminders' } });
                      if (on) await askPermission();
                      s.setReminders({ ...s.reminders, [slot]: { ...r, on } });
                    }}
                  />
                </Pressable>
                {open === slot && r.on ? (
                  <View style={{ marginTop: 12 }}>
                    <TimePicker value={r.time} onChange={(t) => s.setReminders({ ...s.reminders, [slot]: { on: true, time: t } })} />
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
          {!pro ? <View style={styles.planBtn}><Text style={styles.planBtnText}>Try Pro free</Text></View> : null}
        </Pressable>

        <Text style={[type.muted, { fontSize: fs.caption, lineHeight: 18 }]}>{DISCLAIMER}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            Alert.alert('Delete all my data?', 'This deletes your goals, journal and Okio from this phone. It can’t be undone.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete everything', style: 'destructive', onPress: () => { s.reset(); router.replace('/onboarding'); } },
            ])
          }
        >
          <Text style={[type.bodyStrong, { color: colors.danger }]}>Delete my data</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 40 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: 64, height: 64, borderRadius: radius.pill },
  avatarEmpty: { backgroundColor: okio.pink, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.semibold, fontSize: fs.heading, color: colors.ink },
  name: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 27, letterSpacing: -0.5, color: colors.ink },
  record: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 88, paddingHorizontal: 20, paddingTop: 4 },
  recordNum: { fontFamily: fonts.num, fontSize: fs.number, lineHeight: 52, letterSpacing: -1.6, color: colors.ink, minWidth: 64 },
  recordLabel: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, flex: 1 },
  section: { gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h2: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.7, color: colors.ink },
  link: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, textDecorationLine: 'underline' },
  mantra: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.5, color: colors.white, backgroundColor: colors.ink, padding: 20, borderRadius: radius.md, overflow: 'hidden' },
  seg: { flexDirection: 'row', backgroundColor: colors.cardDeep, borderRadius: radius.pill, padding: 4 },
  segBtn: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.white, shadowColor: okio.deep, shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.muted },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.card, backgroundColor: colors.card },
  radio: { width: 22, height: 22, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.faint },
  pro: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 0.4, color: colors.white, backgroundColor: okio.violet, borderRadius: radius.xs, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  remind: { padding: 16, borderRadius: radius.md, backgroundColor: colors.card },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  planCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: 20, backgroundColor: colors.ink },
  planText: { fontFamily: fonts.semibold, fontSize: fs.heading, color: colors.white },
  planBtn: { height: 40, paddingHorizontal: 16, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: colors.white },
  planBtnText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
});
