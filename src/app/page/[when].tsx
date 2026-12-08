import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bubble, Chips, Composer, Typing, type Msg } from '@/components/chat';
import { Mascot } from '@/components/Mascot';
import { BreathButton } from '@/components/ritual';
import { PrimaryButton, soft, success } from '@/components/ui';
import { FEELINGS } from '@/data/feelings';
import { goalOfDay, moveFor } from '@/data/manifest';
import { useT, type Key } from '@/i18n';
import { addDays, hhmm, parse, todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { cycleDay, dueWorries, worryStats, type JournalWhen, type Thought, type ThoughtKind } from '@/lib/ritual';
import { guessKind } from '@/lib/think';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius } from '@/theme';

type Chip = { key: string; label: string; strong?: boolean; color?: string };
type Input =
  | { kind: 'chips'; items: Chip[] }
  | { kind: 'composer'; chips?: Chip[]; placeholder?: string }
  | { kind: 'breath' }
  | { kind: 'end'; locked: boolean }
  | null;

const KIND_COLOR: Record<ThoughtKind, string> = { act: okio.role.act, let: okio.role.close, want: okio.role.manifest };
const KIND_LABEL: Record<ThoughtKind, Key> = { act: 'sort.act', let: 'sort.let', want: 'sort.want' };
const WHENS: Key[] = ['when.morning', 'when.lunch', 'when.afternoon', 'when.evening'];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Your page is a conversation with Okio. Okio asks, listens, answers and does the sorting itself:
 * it guesses whether each thought is a worry to keep, a step you can take or something you want, and
 * you only confirm or change it. The steps follow the research (see DESIGN.md): name the feeling, empty
 * your head, one step and when, worries kept and checked later, tomorrow's list at night, three breaths.
 */
export default function PageChat() {
  const t = useT();
  const { when: raw } = useLocalSearchParams<{ when: string }>();
  const when: JournalWhen = raw === 'morning' ? 'morning' : 'evening';
  const s = useOkio();
  const m = useMascot();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState<Input>(null);
  const [breaths, setBreaths] = useState(0);
  const resolver = useRef<((v: string) => void) | null>(null);
  const alive = useRef(true);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const id = useRef(0);

  const push = (from: Msg['from'], text: string) => setMsgs((x) => [...x, { id: ++id.current, from, text }]);
  /** Okio speaks: a short "typing" pause sized to the message, a soft haptic, then the bubble. */
  const say = async (...lines: string[]) => {
    for (const line of lines) {
      if (!alive.current) return;
      setTyping(true);
      await wait(Math.min(1500, 550 + line.length * 12));
      if (!alive.current) return;
      setTyping(false);
      push('okio', line);
      soft();
      await wait(250);
    }
  };
  const ask = (i: Input) =>
    new Promise<string>((resolve) => {
      resolver.current = resolve;
      setInput(i);
    });
  const answer = (v: string) => {
    const r = resolver.current;
    resolver.current = null;
    setInput(null);
    r?.(v);
  };

  useEffect(() => {
    alive.current = true;
    void run();
    return () => {
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const id = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(id);
  }, [msgs, typing, input]);

  async function run() {
    const st = useOkio.getState();
    const today = todayIso();
    const name = st.name;
    const goal = goalOfDay(st.goals, cycleDay(st.cycleStart, today));
    const page: Record<string, unknown> = {};

    // 1. Name the feeling.
    await say(t(when === 'morning' ? 'chat.hiMorning' : 'chat.hiEvening', { name }));
    const f = await ask({ kind: 'chips', items: FEELINGS.map((x) => ({ key: x.id, label: t(x.key), color: x.color })) });
    push('me', t(FEELINGS.find((x) => x.id === f)!.key));
    page.feeling = f;
    await say(t(`okio.feel.${f}` as Key));

    if (when === 'morning') {
      // 2. Empty your head, one message per thought.
      await say(t('chat.dump'));
      const thoughts: Thought[] = [];
      for (;;) {
        const v = await ask({ kind: 'composer', chips: [{ key: '__done', label: thoughts.length ? t('chip.thatsAll') : t('chip.nothing'), strong: thoughts.length > 0 }] });
        if (v === '__done') break;
        push('me', v);
        thoughts.push({ text: v });
        if (thoughts.length === 1) await say(t('chat.dumpMore'));
      }

      // 3. Okio sorts each thought itself; you confirm or change it.
      if (thoughts.length) await say(t('chat.sortIntro'));
      for (const th of thoughts) {
        const guess = guessKind(th.text);
        await say(t(`chat.sort.${guess}` as Key, { x: th.text }));
        const others = (['let', 'act', 'want'] as ThoughtKind[]).filter((k) => k !== guess);
        const k = await ask({
          kind: 'chips',
          items: [{ key: guess, label: t(`chip.yes.${guess}` as Key), strong: true, color: KIND_COLOR[guess] }, ...others.map((o) => ({ key: o, label: t(KIND_LABEL[o]) }))],
        });
        th.kind = k as ThoughtKind;
        push('me', k === guess ? t(`chip.yes.${guess}` as Key) : t(KIND_LABEL[k as ThoughtKind]));
      }
      page.thoughts = thoughts.length ? thoughts : undefined;

      // 4. One step, and when.
      const acts = thoughts.filter((x) => x.kind === 'act').map((x) => x.text);
      const suggestion = moveFor(goal, cycleDay(st.cycleStart, today));
      await say(acts.length ? t('chat.stepPick') : t('chat.stepNone'));
      const options = [...new Set([...acts, ...(acts.length ? [] : [suggestion])])].slice(0, 4);
      let step = await ask({ kind: 'chips', items: [...options.map((o) => ({ key: o, label: o })), { key: '__own', label: t('page.stepOwn') }] });
      if (step === '__own') {
        await say(t('chat.stepOwn'));
        step = await ask({ kind: 'composer', placeholder: t('page.stepOwnPh') });
      }
      push('me', step);
      await say(t('chat.when'));
      const w = await ask({ kind: 'chips', items: WHENS.map((k) => ({ key: k, label: t(k) })) });
      push('me', t(w as Key));
      page.step = { text: step, when: w };
      await say(t('chat.stepSet'));

      // 5. Okio keeps the worries; what you want stays in sight.
      const lets = thoughts.filter((x) => x.kind === 'let').map((x) => x.text);
      if (lets.length) {
        useOkio.getState().keepWorries(lets);
        const day = parse(addDays(today, 3)).toLocaleDateString(t.locale, { weekday: 'long' });
        await say(lets.length === 1 ? t('chat.kept1', { day }) : t('chat.kept', { n: lets.length, day }));
      }
      if (thoughts.some((x) => x.kind === 'want')) await say(t('chat.want'));
    } else {
      // 2. Did the worries Okio kept happen?
      const due = dueWorries(st.worries, today);
      for (const wr of due) {
        await say(t('chat.check', { date: parse(wr.keptOn).toLocaleDateString(t.locale, { weekday: 'long' }), x: wr.text }));
        const o = await ask({ kind: 'chips', items: (['no', 'better', 'yes'] as const).map((k) => ({ key: k, label: t(`check.${k}`) })) });
        push('me', t(`check.${o}` as Key));
        useOkio.getState().answerWorry(wr.id, o as 'no' | 'better' | 'yes');
        await say(t(`okio.check.${o}` as Key));
      }
      if (due.length) {
        const ws = worryStats(useOkio.getState().worries);
        await say(t('chat.checkTotal', { didnt: ws.didnt, checked: ws.checked }));
      }

      // 3. Tomorrow's list, so the head can rest (Scullin 2018).
      await say(t('chat.tomorrow'));
      const items: string[] = [];
      for (;;) {
        const v = await ask({ kind: 'composer', chips: [{ key: '__done', label: items.length ? t('chip.thatsAll') : t('chip.nothing'), strong: items.length > 0 }] });
        if (v === '__done') break;
        push('me', v);
        items.push(v);
      }
      if (items.length) {
        page.tomorrow = items.join('\n');
        await say(items.length === 1 ? t('chat.tomorrowDone1') : t('chat.tomorrowDone', { n: items.length }));
      }

      // 4. One good thing.
      await say(t('chat.good'));
      const g = await ask({ kind: 'composer', chips: [{ key: '__skip', label: t('common.skip') }] });
      if (g !== '__skip') {
        push('me', g);
        page.good = g;
        await say(t('okio.good'));
      }
    }

    // Last: three breaths with your mantra, then Okio closes the page.
    await say(st.mantra ? t('chat.breatheMantra', { mantra: st.mantra }) : t('chat.breathe'));
    await ask({ kind: 'breath' });
    const locked = useOkio.getState().write((x) => ({ ...x, journal: { ...x.journal, [when]: { ...x.journal?.[when], ...page, at: hhmm() } } }));
    success();
    await say(t(when === 'morning' ? 'chat.closeMorning' : 'chat.closeEvening'));
    setInput({ kind: 'end', locked });
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.head}>
        <Mascot seed={m.seed} size={44} mood={typing ? 'happy' : 'calm'} color={Math.max(0.5, m.color)} bond={m.bond} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>Okio</Text>
          <Text style={styles.sub}>{typing ? t('chat.typing') : t(when === 'morning' ? 'page.morning' : 'page.evening')}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.close}>{t('common.close')}</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        <ScrollView ref={scroll} contentContainerStyle={styles.thread} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {msgs.map((x) => <Bubble key={x.id} m={x} />)}
          {typing ? <Typing /> : null}
          {input?.kind === 'chips' ? <Chips items={input.items} onPick={answer} /> : null}
          {input?.kind === 'composer' && input.chips ? <Chips items={input.chips} onPick={answer} /> : null}
          {input?.kind === 'breath' ? (
            <View style={{ alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <BreathButton count={breaths} need={3} onBreath={() => setBreaths((n) => { if (n + 1 >= 3) setTimeout(() => answer('done'), 500); return n + 1; })} />
              <Pressable onPress={() => answer('skip')} hitSlop={8}><Text style={styles.skip}>{t('common.skip')}</Text></Pressable>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.foot}>
          {input?.kind === 'composer' ? <Composer onSend={answer} placeholder={input.placeholder} /> : null}
          {input?.kind === 'end' ? (
            <PrimaryButton label={t('cel.back')} onPress={() => (input.locked ? router.replace('/celebrate') : router.back())} />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: gutter, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  name: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  sub: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.muted },
  close: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.muted },
  thread: { paddingHorizontal: gutter, paddingTop: 20, paddingBottom: 24, gap: 10 },
  skip: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.muted, textDecorationLine: 'underline' },
  foot: { paddingHorizontal: 12, paddingBottom: 8, paddingTop: 4, borderRadius: radius.lg },
});
