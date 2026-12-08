import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { CameraIcon, CheckIcon } from '@/components/icons';
import { HOW, KindIcon } from '@/components/measured';
import { PrimaryButton, success, tap } from '@/components/ui';
import { arcById, type Verify } from '@/data/arcs';
import { useAccent, type Accent } from '@/lib/accent';
import { dayNumber, emptyDay, missionFor, todayIso } from '@/lib/arc-logic';
import { addWater, healthName } from '@/lib/health';
import { measure, minWords, missionVerify, passed, words, type RuleLog, type Shot } from '@/lib/measure';
import { takePhoto } from '@/lib/proof';
import { useHealth } from '@/lib/useHealth';
import { CHECK_STEPS, verifyProof, type Check } from '@/lib/verify';
import { useArc } from '@/store/arc';
import { colors, fonts, gutter, type } from '@/theme';

/** One rule, measured: the sheet changes with how the rule is measured. */
export default function RuleSheet() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const s = useArc();
  const accent = useAccent();
  const health = useHealth();
  if (!s.active) return null;
  const arc = arcById(s.active.arcId)!;
  const t = todayIso();
  const d = s.days[t] ?? emptyDay(arc);
  const isMission = key === 'm';
  const rule = isMission ? null : arc.rules[Number(key.slice(1))];
  const title = isMission ? missionFor(arc, dayNumber(arc, s.active.start, t)) : rule!.title;
  const v: Verify = isMission ? missionVerify(title) : rule!.verify;
  const log: RuleLog = d.log?.[key] ?? {};
  const m = measure(v, log, health.data);

  const done = (locked: boolean) => {
    if (!locked) return;
    success();
    router.replace('/celebrate');
  };
  const props = { v, log, ruleKey: key, accent, done };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <View style={[styles.icon, { backgroundColor: m.done ? accent.soft : colors.card }]}>
            <KindIcon kind={v.kind} color={m.done ? accent.deep : colors.ink} size={24} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={type.label}>{isMission ? "Today's mission" : arc.name}</Text>
            <Text style={styles.title}>{title}</Text>
            {rule?.detail ? <Text style={type.muted}>{rule.detail}</Text> : null}
          </View>
        </View>

        <View style={[styles.status, m.done && { backgroundColor: accent.soft }]}>
          {m.done ? <View style={[styles.tick, { backgroundColor: accent.accent }]}><CheckIcon size={14} /></View> : null}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.statusText, m.done && { color: accent.deep }]}>{m.done ? `Done · ${m.label}` : m.label}</Text>
            <Text style={[styles.how, m.done && { color: accent.deep }]}>Measured by: {HOW[v.kind].toLowerCase()}</Text>
          </View>
        </View>

        {v.kind === 'steps' || v.kind === 'workout' || v.kind === 'water' ? <HealthPart {...props} health={health} /> : null}
        {v.kind === 'read' ? <ReadPart {...props} /> : null}
        {v.kind === 'meal' ? <MealPart {...props} /> : null}
        {v.kind === 'timer' ? <TimerPart {...props} /> : null}
        {v.kind === 'wake' || v.kind === 'photo' ? <PhotoPart {...props} /> : null}
        {v.kind === 'honour' ? <HonourPart {...props} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type PartProps = { v: Verify; log: RuleLog; ruleKey: string; accent: Accent; done: (locked: boolean) => void };

function HealthPart({ v, log, ruleKey, accent, done, health }: PartProps & { health: ReturnType<typeof useHealth> }) {
  const s = useArc();
  const data = health.data;
  return (
    <View style={{ gap: 16 }}>
      {!health.available ? (
        <Note title={`${healthName} only works in the app on your phone`} text={v.kind === 'water' ? 'Here you can log glasses by hand.' : 'Open Okio on your iPhone or Android phone to count this automatically.'} />
      ) : !health.connected ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Connect {healthName}</Text>
          <Text style={type.muted}>
            Okio reads your steps, workouts and water from {healthName}
            {Platform.OS === 'android' ? ' (Samsung Health, Fitbit and Google Fit sync into it)' : ' (and from your Apple Watch)'}. Nothing to type, nothing to fake.
          </Text>
          <PrimaryButton label={`Connect ${healthName}`} onPress={health.connect} />
        </View>
      ) : null}

      {v.kind === 'workout' ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Today's workouts</Text>
          {(data?.workouts ?? []).length === 0 ? (
            <Text style={type.muted}>No workouts yet. Start one on your watch or in any fitness app that saves to {healthName}.</Text>
          ) : (
            data!.workouts.map((w) => {
              const long = w.minutes >= v.minutes;
              const outdoor = w.outdoor === true || !!log.outdoor?.[w.id];
              return (
                <View key={w.id} style={styles.wRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.bodyStrong}>{w.minutes} min</Text>
                    <Text style={type.muted}>
                      {w.start.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · {long ? 'counts' : `under ${v.minutes} min`}
                    </Text>
                  </View>
                  {v.outdoor ? (
                    <Pressable
                      accessibilityRole="switch"
                      accessibilityState={{ checked: outdoor }}
                      disabled={w.outdoor === true}
                      onPress={() => done(s.logRule(ruleKey, (p) => ({ ...p, outdoor: { ...p.outdoor, [w.id]: true } })))}
                      style={[styles.tag, outdoor && { backgroundColor: accent.soft }]}
                    >
                      <Text style={[styles.tagText, outdoor && { color: accent.deep }]}>{outdoor ? 'Outdoors' : 'Was outdoors?'}</Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })
          )}
        </View>
      ) : null}

      {v.kind === 'water' ? (
        <View style={styles.card}>
          <Text style={styles.big}>{((Math.max(data?.waterMl ?? 0, log.waterMl ?? 0)) / 1000).toFixed(2)} L</Text>
          <Text style={type.muted}>
            {health.connected ? `Logged here or in any app or smart bottle that saves to ${healthName}.` : 'Tap each time you finish a glass or a bottle.'}
          </Text>
          <View style={styles.waterBtns}>
            {[250, 500, 750].map((ml) => (
              <Pressable
                key={ml}
                accessibilityRole="button"
                onPress={async () => {
                  tap();
                  if (health.connected && (await addWater(ml))) await health.refresh();
                  else done(s.logRule(ruleKey, (p) => ({ ...p, waterMl: (p.waterMl ?? 0) + ml })));
                }}
                style={({ pressed }) => [styles.waterBtn, { backgroundColor: accent.soft }, pressed && { transform: [{ scale: 0.97 }] }]}
              >
                <Text style={[styles.waterNum, { color: accent.deep }]}>+{ml}</Text>
                <Text style={[styles.tagText, { color: accent.deep }]}>ml</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {v.kind === 'steps' && health.connected ? (
        <View style={styles.card}>
          <Text style={styles.big}>{(data?.steps ?? 0).toLocaleString('en-US')}</Text>
          <Text style={type.muted}>steps today, updated every minute while Okio is open.</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Takes a camera photo and refuses one that was already used for another proof. */
async function freshPhoto(): Promise<{ shot: Shot; base64: string } | { error: string } | null> {
  const p = await takePhoto();
  if (!p) return null;
  const s = useArc.getState();
  if (s.proofHashes.includes(p.hash)) return { error: 'This photo was already used as proof. Take a new one.' };
  s.rememberHash(p.hash);
  return { shot: { uri: p.uri, at: p.at, verdict: 'pending', hash: p.hash }, base64: p.base64 };
}

function Checking({ kind, accent }: { kind: Check['kind']; accent: Accent }) {
  const steps = CHECK_STEPS[kind];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, steps.length - 1)), 1100);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <View style={[styles.checking, { backgroundColor: accent.soft }]} accessibilityLiveRegion="polite">
      <ActivityIndicator color={accent.deep} />
      <Text style={[type.bodyStrong, { color: accent.deep }]}>{steps[i]}…</Text>
    </View>
  );
}

function VerdictNote({ verdict, reason, accent }: { verdict?: Shot['verdict']; reason?: string; accent: Accent }) {
  if (!verdict || verdict === 'pending') return null;
  const ok = passed(verdict);
  return (
    <View style={[styles.verdict, { backgroundColor: ok ? accent.soft : '#FDECEC' }]}>
      <Text style={[type.bodyStrong, { color: ok ? accent.deep : colors.danger }]}>{verdict === 'preview' ? 'Counted (not checked)' : ok ? 'Okio checked it' : 'Not accepted'}</Text>
      {reason ? <Text style={[type.muted, { color: ok ? accent.deep : colors.danger }]}>{reason}</Text> : null}
    </View>
  );
}

function ReadPart({ v, log, ruleKey, accent, done }: PartProps) {
  const s = useArc();
  const pages = v.kind === 'read' ? v.pages : 10;
  const [summary, setSummary] = useState(log.summary ?? '');
  const [photo, setPhoto] = useState<{ shot: Shot; base64: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const shot = photo?.shot ?? log.photos?.[0];
  const need = minWords(pages);
  const count = words(summary);
  const ready = !!photo && count >= need;
  return (
    <View style={{ gap: 16 }}>
      <Text style={type.muted}>Take a photo of a page you read today, then write in your own words what the {pages} pages were about. Okio compares the two.</Text>
      <PhotoSlot uri={shot?.uri} label="Photo of a page" onPress={async () => {
        const r = await freshPhoto();
        if (!r) return;
        if ('error' in r) return setError(r.error);
        setError('');
        setPhoto(r);
      }} />
      <View>
        <TextInput
          value={summary}
          onChangeText={setSummary}
          placeholder={`What were these ${pages} pages about? Ideas, names, what you'll remember…`}
          placeholderTextColor={colors.faint}
          multiline
          style={styles.input}
          accessibilityLabel="Summary of what you read"
        />
        <Text style={[styles.counter, count >= need && { color: accent.deep }]}>{count} / {need} words</Text>
      </View>
      {error ? <Text style={[type.muted, { color: colors.danger }]}>{error}</Text> : null}
      {busy ? <Checking kind="read" accent={accent} /> : <VerdictNote verdict={log.verdict} reason={log.reason} accent={accent} />}
      {!busy ? (
        <PrimaryButton
          label={passed(log.verdict) ? 'Check again' : 'Check with Okio'}
          disabled={!ready}
          onPress={async () => {
            if (!photo) return;
            setBusy(true);
            const res = await verifyProof({ kind: 'read', pages, summary, images: [photo.base64] });
            setBusy(false);
            done(s.logRule(ruleKey, { photos: [{ ...photo.shot, verdict: res.verdict, reason: res.reason }], summary, verdict: res.verdict, reason: res.reason }));
          }}
        />
      ) : null}
    </View>
  );
}

function MealPart({ v, log, ruleKey, accent, done }: PartProps) {
  const s = useArc();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const shots = log.photos ?? [];
  const diet = v.kind === 'meal' ? v.diet : '';
  return (
    <View style={{ gap: 16 }}>
      <Text style={type.muted}>Photo of every meal before you eat it. Okio checks each one against your diet: {diet}</Text>
      <View style={styles.meals}>
        {shots.map((sh, i) => (
          <View key={sh.uri} style={styles.meal}>
            <Image source={{ uri: sh.uri }} style={StyleSheet.absoluteFill} accessibilityLabel={`Meal ${i + 1}`} />
            <View style={[styles.mealTag, { backgroundColor: passed(sh.verdict) ? accent.accent : sh.verdict === 'rejected' ? colors.danger : 'rgba(10,10,10,0.6)' }]}>
              <Text style={styles.mealTagText}>{sh.at} · {sh.verdict === 'preview' ? 'counted' : passed(sh.verdict) ? 'ok' : sh.verdict}</Text>
            </View>
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={async () => {
            const r = await freshPhoto();
            if (!r) return;
            if ('error' in r) return setError(r.error);
            setError('');
            setBusy(true);
            const res = await verifyProof({ kind: 'meal', diet, images: [r.base64] });
            setBusy(false);
            done(s.logRule(ruleKey, (p) => ({ ...p, photos: [...(p.photos ?? []), { ...r.shot, verdict: res.verdict, reason: res.reason }] })));
          }}
          style={[styles.meal, styles.mealAdd]}
        >
          <CameraIcon color={colors.ink} />
          <Text style={type.label}>Add a meal</Text>
        </Pressable>
      </View>
      {error ? <Text style={[type.muted, { color: colors.danger }]}>{error}</Text> : null}
      {busy ? <Checking kind="meal" accent={accent} /> : <VerdictNote verdict={shots.at(-1)?.verdict} reason={shots.at(-1)?.reason} accent={accent} />}
    </View>
  );
}

/** Focus timer: only counts while Okio is open and in front, saved every few seconds. */
function TimerPart({ v, log, ruleKey, accent, done }: PartProps) {
  const s = useArc();
  const goal = v.kind === 'timer' ? v.minutes * 60 : 0;
  const [running, setRunning] = useState(false);
  const [sec, setSec] = useState(log.timerSec ?? 0);
  const saved = useRef(sec);
  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setSec((n) => n + 1), 1000);
    const sub = AppState.addEventListener('change', (st) => st !== 'active' && setRunning(false));
    return () => {
      clearInterval(tick);
      sub.remove();
    };
  }, [running]);
  useEffect(() => {
    if (sec - saved.current >= 5 || (sec >= goal && saved.current < goal) || (!running && sec !== saved.current)) {
      saved.current = sec;
      const locked = s.logRule(ruleKey, { timerSec: sec });
      if (sec >= goal) setRunning(false);
      done(locked);
    }
  }, [sec, running, goal, ruleKey, s, done]);
  const left = Math.max(0, goal - sec);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  return (
    <View style={{ gap: 16, alignItems: 'stretch' }}>
      <View style={[styles.timer, { backgroundColor: running ? accent.soft : colors.card }]}>
        <Text style={[styles.timerNum, running && { color: accent.deep }]} accessibilityRole="timer">{mm}:{ss}</Text>
        <Text style={type.muted}>{left ? `${v.kind === 'timer' ? v.label : 'Focus'} · stays on Okio, pauses if you leave` : 'Done for today'}</Text>
      </View>
      {left ? <PrimaryButton label={running ? 'Pause' : sec ? 'Resume' : 'Start'} onPress={() => setRunning((r) => !r)} /> : null}
    </View>
  );
}

function PhotoPart({ v, log, ruleKey, accent, done }: PartProps) {
  const s = useArc();
  const [error, setError] = useState('');
  const shot = log.photos?.at(-1);
  const label = v.kind === 'photo' ? v.label : v.kind === 'wake' ? `you, up before ${v.by}` : 'proof';
  return (
    <View style={{ gap: 16 }}>
      <Text style={type.muted}>{v.kind === 'wake' ? `A camera photo taken before ${v.by}. The time is stamped when you take it.` : `A camera photo of ${label}, taken now.`}</Text>
      <PhotoSlot uri={shot?.uri} label={shot ? `Taken at ${shot.at}` : 'Take the photo'} onPress={async () => {
        const r = await freshPhoto();
        if (!r) return;
        if ('error' in r) return setError(r.error);
        setError('');
        done(s.logRule(ruleKey, (p) => ({ ...p, photos: [...(p.photos ?? []), { ...r.shot, verdict: 'ok' }] })));
      }} />
      {error ? <Text style={[type.muted, { color: colors.danger }]}>{error}</Text> : null}
      {shot ? <VerdictNote verdict={shot.verdict} accent={accent} /> : null}
    </View>
  );
}

function HonourPart({ log, ruleKey, done }: PartProps) {
  const s = useArc();
  return (
    <View style={{ gap: 16 }}>
      <Note title="A phone can't measure this one (yet)" text="So it's your word. Your squad sees what you confirm, and a streak built on lies isn't one you'll be proud of." />
      <PrimaryButton
        label={log.confirmedAt ? `Confirmed at ${log.confirmedAt} · undo` : 'I did it today'}
        variant={log.confirmedAt ? 'ghost' : 'dark'}
        onPress={() => done(s.logRule(ruleKey, (p) => {
          const now = new Date();
          const at = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          return { ...p, confirmedAt: p.confirmedAt ? undefined : at };
        }))}
      />
    </View>
  );
}

function PhotoSlot({ uri, label, onPress }: { uri?: string; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.slot, pressed && { opacity: 0.8 }]}>
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} /> : null}
      <View style={[styles.slotTag, uri && { backgroundColor: 'rgba(10,10,10,0.6)' }]}>
        <CameraIcon size={20} color={uri ? colors.white : colors.ink} />
        <Text style={[type.bodyStrong, uri && { color: colors.white }]}>{uri ? 'Retake' : label}</Text>
      </View>
    </Pressable>
  );
}

function Note({ title, text }: { title: string; text: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={type.muted}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: 32, paddingBottom: 48, gap: 20 },
  head: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  icon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 30, letterSpacing: -0.8, color: colors.ink, marginTop: 4, marginBottom: 4 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.card },
  statusText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, color: colors.ink },
  how: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 16, color: colors.muted },
  tick: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 24, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 12 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.ink },
  big: { fontFamily: fonts.num, fontSize: 48, lineHeight: 52, letterSpacing: -1.6, color: colors.ink },
  wRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  tag: { height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.card, justifyContent: 'center' },
  tagText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  waterBtns: { flexDirection: 'row', gap: 8 },
  waterBtn: { flex: 1, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  waterNum: { fontFamily: fonts.num, fontSize: 22, letterSpacing: -0.5 },
  input: { minHeight: 140, borderRadius: 20, backgroundColor: colors.card, padding: 16, paddingTop: 16, fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.ink, textAlignVertical: 'top' },
  counter: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, textAlign: 'right', marginTop: 8 },
  checking: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20 },
  verdict: { padding: 16, borderRadius: 20, gap: 4 },
  meals: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  meal: { width: '31.5%', aspectRatio: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.card },
  mealAdd: { alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed', backgroundColor: colors.bg },
  mealTag: { position: 'absolute', left: 4, right: 4, bottom: 4, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mealTagText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.white },
  timer: { borderRadius: 32, paddingVertical: 40, alignItems: 'center', gap: 8 },
  timerNum: { fontFamily: fonts.num, fontSize: 72, lineHeight: 76, letterSpacing: -2.4, color: colors.ink, fontVariant: ['tabular-nums'] },
  slot: { height: 220, borderRadius: 24, backgroundColor: colors.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  slotTag: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.bg },
});
