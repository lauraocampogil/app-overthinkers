import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { useT } from '@/i18n';
import { colors, fonts, fs, radius } from '@/theme';

import { tap } from './ui';

export type Msg = { id: number; from: 'okio' | 'me'; text: string };

/** One message. Okio's sit left on white; yours sit right on black. */
export function Bubble({ m }: { m: Msg }) {
  const okio = m.from === 'okio';
  return (
    <Animated.View entering={FadeInUp.duration(380)} style={[styles.bubble, okio ? styles.okio : styles.me]}>
      <Text style={[styles.text, !okio && { color: colors.white }]}>{m.text}</Text>
    </Animated.View>
  );
}

/** Okio is thinking. */
export function Typing() {
  const o = useSharedValue(0.3);
  useEffect(() => {
    o.value = withRepeat(withSequence(withTiming(1, { duration: 400 }), withTiming(0.3, { duration: 400 })), -1);
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View style={[styles.bubble, styles.okio, st, { flexDirection: 'row', gap: 4, paddingVertical: 16 }]}>
      {[0, 1, 2].map((k) => <View key={k} style={styles.dot} />)}
    </Animated.View>
  );
}

/** Quick replies: tap one instead of typing. The first can be highlighted as Okio's suggestion. */
export function Chips({ items, onPick }: { items: { key: string; label: string; strong?: boolean; color?: string }[]; onPick: (key: string) => void }) {
  return (
    <Animated.View entering={FadeIn.duration(300)} style={styles.chips}>
      {items.map((c) => (
        <Pressable key={c.key} accessibilityRole="button" onPress={() => { tap(); onPick(c.key); }} style={({ pressed }) => [styles.chip, c.strong && styles.chipStrong, c.color ? { backgroundColor: c.color, borderColor: c.strong ? colors.ink : c.color } : null, pressed && { transform: [{ scale: 0.97 }] }]}>
          <Text style={[styles.chipText, c.strong && !c.color && { color: colors.white }]}>{c.label}</Text>
        </Pressable>
      ))}
    </Animated.View>
  );
}

/** Write or talk to Okio. Speech becomes text on the phone; you send it like a message. */
export function Composer({ onSend, placeholder, onLevel }: { onSend: (text: string) => void; placeholder?: string; onLevel?: (level: number) => void }) {
  const t = useT();
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const base = useRef('');
  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => { setListening(false); onLevel?.(0); });
  // Your voice makes Okio's aura swell (volume is -2..10).
  useSpeechRecognitionEvent('volumechange', (e) => onLevel?.(Math.max(0, Math.min(1, e.value / 10))));
  useSpeechRecognitionEvent('result', (e) => {
    const said = e.results[0]?.transcript ?? '';
    setText([base.current, said].filter(Boolean).join(' '));
    if (e.isFinal) base.current = [base.current, said].filter(Boolean).join(' ');
  });
  useSpeechRecognitionEvent('error', (e) => {
    setListening(false);
    if (e.error !== 'aborted' && e.error !== 'no-speech') setError(e.error === 'not-allowed' ? t('voice.noMic') : t('voice.fail'));
  });
  const mic = async () => {
    tap();
    setError(null);
    if (listening) return ExpoSpeechRecognitionModule.stop();
    try {
      const p = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!p.granted) return setError(t('voice.noMic'));
      base.current = text;
      ExpoSpeechRecognitionModule.start({ lang: t.locale, interimResults: true, continuous: true, addsPunctuation: true, volumeChangeEventOptions: { enabled: true, intervalMillis: 120 } });
    } catch {
      setError(t('voice.unavailable'));
    }
  };
  const send = () => {
    const v = text.trim();
    if (!v) return;
    if (listening) ExpoSpeechRecognitionModule.stop();
    tap();
    onSend(v);
    setText('');
    base.current = '';
  };
  return (
    <View style={{ gap: 6 }}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.composer}>
        <Pressable accessibilityRole="button" accessibilityLabel={listening ? t('voice.listening') : t('voice.say')} onPress={mic} style={[styles.round, listening && { backgroundColor: colors.ink }]}>
          <Svg width={20} height={20} viewBox="0 0 24 24">
            {listening ? <Rect x={7} y={7} width={10} height={10} rx={2} fill={colors.white} /> : (
              <>
                <Path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" fill={colors.ink} />
                <Path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke={colors.ink} strokeWidth={2} strokeLinecap="round" fill="none" />
              </>
            )}
          </Svg>
        </Pressable>
        <TextInput
          value={text}
          onChangeText={(v) => { setText(v); base.current = v; }}
          placeholder={listening ? t('voice.listening') : placeholder ?? t('chat.ph')}
          placeholderTextColor={colors.faint}
          style={styles.input}
          multiline
          onSubmitEditing={send}
          blurOnSubmit={false}
          returnKeyType="send"
          accessibilityLabel={placeholder ?? t('chat.ph')}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={t('chat.send')} onPress={send} disabled={!text.trim()} style={[styles.round, styles.send, !text.trim() && { opacity: 0.3 }]}>
          <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M12 19V5M5 12l7-7 7 7" stroke={colors.white} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { maxWidth: '84%', paddingHorizontal: 18, paddingVertical: 13, borderRadius: radius.lg },
  okio: { alignSelf: 'flex-start', backgroundColor: colors.card, borderBottomLeftRadius: radius.xs },
  me: { alignSelf: 'flex-end', backgroundColor: colors.ink, borderBottomRightRadius: radius.xs },
  text: { fontFamily: fonts.medium, fontSize: fs.body, lineHeight: 24, color: colors.ink },
  dot: { width: 7, height: 7, borderRadius: radius.pill, backgroundColor: colors.faint },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' },
  chip: { backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 12, borderWidth: 1.5, borderColor: colors.line },
  chipStrong: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, backgroundColor: colors.card, borderRadius: radius.lg, padding: 6 },
  round: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  send: { backgroundColor: colors.ink },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: fs.body, color: colors.ink, minHeight: 44, maxHeight: 120, paddingTop: 11, paddingBottom: 11 },
  error: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.muted, paddingHorizontal: 8 },
});
