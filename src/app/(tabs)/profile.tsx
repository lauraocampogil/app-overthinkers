import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Mascot } from '@/components/Mascot';
import { Chip, fieldStyle, tap } from '@/components/ui';
import { affirmationFor, DISCLAIMER, isUnsafeGoal, METHODS, REMINDER_TIMES, SLOT_LABEL, SLOTS, TRAITS } from '@/data/manifest';
import { useAccent } from '@/lib/accent';
import { todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { askPermission } from '@/lib/notifications';
import { pickAvatar } from '@/lib/proof';
import { cycleDay } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, gutter, type } from '@/theme';

const PLAN_LABEL = { free: 'Free', monthly: 'Pro · monthly', yearly: 'Pro · yearly', founder: 'Founder' } as const;

/** "Her": who you're becoming, how Okio talks to you, and your plan. */
export default function Her() {
  const s = useOkio();
  const accent = useAccent();
  const okio = useMascot();
  const pro = isPro(s.plan);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(s.ego);
  const [open, setOpen] = useState<string | null>(null);
  const day = cycleDay(s.cycleStart, todayIso());
  const unsafe = isUnsafeGoal(draft.vision);

  const photo = async () => {
    tap();
    const uri = await pickAvatar('library');
    if (uri) s.setAvatar(uri);
  };
  const save = () => {
    if (!draft.name.trim() || unsafe) return;
    tap();
    s.setEgo({ ...draft, name: draft.name.trim(), vision: draft.vision.trim() });
    setEditing(false);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Pressable accessibilityRole="button" accessibilityLabel="Change your photo" onPress={photo}>
            {s.avatar ? <Image source={{ uri: s.avatar }} style={styles.avatar} /> : <View style={[styles.avatar, { backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }]}><Text style={styles.initial}>{(s.name || 'Y')[0].toUpperCase()}</Text></View>}
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{s.name || 'You'}</Text>
            <Text style={type.muted}>Becoming {s.ego.name} · day {day} of 30</Text>
          </View>
        </View>

        {/* Her card */}
        <View style={[styles.card, { backgroundColor: accent.soft }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Mascot seed={okio.seed} size={64} mood="happy" color={okio.color} bond={okio.bond} />
            <View style={{ flex: 1 }}>
              <Text style={[type.label, { color: accent.deep }]}>Your alter ego</Text>
              <Text style={[styles.egoName, { color: accent.deep }]}>{s.ego.name}</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={() => { tap(); setDraft(s.ego); setEditing(!editing); }} style={styles.editBtn}>
              <Text style={styles.editText}>{editing ? 'Cancel' : 'Edit'}</Text>
            </Pressable>
          </View>
          {editing ? (
            <View style={{ gap: 12 }}>
              <TextInput value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} placeholder="Her name" placeholderTextColor={colors.faint} style={[fieldStyle, { backgroundColor: colors.white }]} />
              <Text style={[type.label, { color: accent.deep }]}>Up to 3 traits</Text>
              <View style={styles.wrap}>
                {TRAITS.map((t) => {
                  const on = draft.traits.includes(t);
                  return <Chip key={t} label={t} on={on} onPress={() => setDraft({ ...draft, traits: on ? draft.traits.filter((x) => x !== t) : draft.traits.length < 3 ? [...draft.traits, t] : draft.traits })} />;
                })}
              </View>
              <TextInput value={draft.vision} onChangeText={(vision) => setDraft({ ...draft, vision })} placeholder="The life she lives, in one sentence" placeholderTextColor={colors.faint} multiline style={[fieldStyle, { backgroundColor: colors.white, minHeight: 88 }]} />
              {unsafe ? <Text style={[type.muted, { color: colors.danger }]}>Keep it about how she feels, not a number on a scale.</Text> : null}
              <Pressable accessibilityRole="button" onPress={save} style={[styles.save, { opacity: draft.name.trim() && !unsafe ? 1 : 0.4 }]}>
                <Text style={styles.saveText}>Save her</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={[styles.aff, { color: accent.deep }]}>“{affirmationFor(s.ego, day)}”</Text>
              <View style={styles.wrap}>
                {s.ego.traits.map((t) => (
                  <View key={t} style={styles.tag}><Text style={[styles.tagText, { color: accent.deep }]}>{t}</Text></View>
                ))}
              </View>
              {s.ego.vision ? <Text style={[type.body, { color: accent.deep }]}>{s.ego.vision}</Text> : null}
            </>
          )}
        </View>

        {/* Method */}
        <View style={{ gap: 12 }}>
          <Text style={styles.h2}>Morning method</Text>
          {METHODS.map((m) => {
            const locked = m.pro && !pro;
            const on = s.method === m.id;
            return (
              <Pressable
                key={m.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => { tap(); if (locked) router.push('/paywall'); else s.setMethod(m.id); }}
                style={[styles.row, on && { borderColor: colors.ink }]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={type.bodyStrong}>{m.name}</Text>
                  <Text style={type.muted}>{m.blurb}</Text>
                </View>
                {locked ? <Text style={styles.pro}>PRO</Text> : <View style={[styles.radio, on && { borderColor: colors.ink, borderWidth: 7 }]} />}
              </Pressable>
            );
          })}
        </View>

        {/* Reminders */}
        <View style={{ gap: 12 }}>
          <Text style={styles.h2}>Notes from her</Text>
          <Text style={[type.muted, { marginTop: -4 }]}>One a day is plenty. She never nags.</Text>
          {SLOTS.map((slot) => {
            const r = s.reminders[slot];
            return (
              <View key={slot} style={styles.remind}>
                <Pressable style={{ flexDirection: 'row', alignItems: 'center' }} onPress={() => r.on && setOpen(open === slot ? null : slot)}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.bodyStrong}>{SLOT_LABEL[slot]}</Text>
                    <Text style={type.muted}>{r.on ? `${r.time} · tap to change` : 'Off'}</Text>
                  </View>
                  <Switch
                    value={r.on}
                    trackColor={{ true: colors.ink, false: colors.line }}
                    onValueChange={async (on) => {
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

        {/* Plan */}
        <Pressable accessibilityRole="button" onPress={() => { tap(); if (!pro) router.push('/paywall'); }} style={[styles.planCard, { backgroundColor: colors.ink }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[type.label, { color: colors.faint }]}>Plan</Text>
            <Text style={styles.planText}>{PLAN_LABEL[s.plan]}</Text>
          </View>
          {!pro ? <View style={[styles.planBtn, { backgroundColor: accent.accent }]}><Text style={styles.planBtnText}>Try Pro</Text></View> : null}
        </Pressable>

        <Text style={[type.muted, { fontSize: 13, lineHeight: 18 }]}>{DISCLAIMER}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            Alert.alert('Start over?', 'This deletes your journal, her and your vision board from this phone.', [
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
  initial: { fontFamily: fonts.semibold, fontSize: 26, color: colors.ink },
  name: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 32, letterSpacing: -1, color: colors.ink },
  card: { borderRadius: 28, padding: 20, gap: 16 },
  egoName: { fontFamily: fonts.semibold, fontSize: 24, letterSpacing: -0.7 },
  editBtn: { height: 36, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.white, justifyContent: 'center' },
  editText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  aff: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.7)', justifyContent: 'center' },
  tagText: { fontFamily: fonts.medium, fontSize: 13 },
  save: { height: 52, borderRadius: 26, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.white },
  h2: { fontFamily: fonts.semibold, fontSize: 22, letterSpacing: -0.7, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, borderWidth: 1.5, borderColor: colors.line },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.faint },
  pro: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.4, color: colors.white, backgroundColor: colors.ink, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  remind: { padding: 16, borderRadius: 20, backgroundColor: colors.card },
  planCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, padding: 20 },
  planText: { fontFamily: fonts.semibold, fontSize: 20, color: colors.white },
  planBtn: { height: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center' },
  planBtnText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
});
