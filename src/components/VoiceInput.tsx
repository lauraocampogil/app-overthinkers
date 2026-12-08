import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors, fonts, fs, radius } from '@/theme';

import { fieldStyle, tap } from './ui';

const locale = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale || 'en-US';
  } catch {
    return 'en-US';
  }
};

/**
 * A journal field you can type into or talk to. Speech is turned into text on the phone (on-device
 * recognition where available); the words are added to what is already written.
 */
export function VoiceInput({ value, onChange, placeholder, minHeight = 200, autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; minHeight?: number; autoFocus?: boolean }) {
  const [listening, setListening] = useState(false);
  const [live, setLive] = useState('');
  const [error, setError] = useState<string | null>(null);
  const base = useRef(value);

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    setLive('');
  });
  useSpeechRecognitionEvent('result', (e) => {
    const said = e.results[0]?.transcript ?? '';
    if (e.isFinal) {
      const joined = [base.current.trim(), said.trim()].filter(Boolean).join(base.current.trim() ? ' ' : '');
      base.current = joined;
      onChange(joined);
      setLive('');
    } else setLive(said);
  });
  useSpeechRecognitionEvent('error', (e) => {
    setListening(false);
    if (e.error !== 'aborted' && e.error !== 'no-speech') setError(e.error === 'not-allowed' ? 'Allow the microphone in Settings to talk instead of typing.' : "Couldn't hear you. Try again or type.");
  });

  const toggle = async () => {
    tap();
    setError(null);
    if (listening) return ExpoSpeechRecognitionModule.stop();
    try {
      const p = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!p.granted) return setError('Allow the microphone in Settings to talk instead of typing.');
      base.current = value;
      ExpoSpeechRecognitionModule.start({ lang: locale(), interimResults: true, continuous: true, requiresOnDeviceRecognition: false, addsPunctuation: true });
    } catch {
      setError('Talking isn’t available on this device. You can type.');
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <View>
        <TextInput
          value={listening && live ? `${value}${value ? ' ' : ''}${live}` : value}
          onChangeText={(v) => { base.current = v; onChange(v); }}
          multiline
          autoFocus={autoFocus}
          editable={!listening}
          placeholder={placeholder}
          placeholderTextColor={colors.faint}
          style={[fieldStyle, styles.field, { minHeight }]}
        />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={listening ? 'Stop talking' : 'Talk instead of typing'} onPress={toggle} style={[styles.mic, listening && styles.micOn]}>
        <MicIcon color={listening ? colors.white : colors.ink} on={listening} />
        <Text style={[styles.micText, listening && { color: colors.white }]}>{listening ? 'Listening… tap to stop' : 'Say it out loud'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function MicIcon({ color, on }: { color: string; on: boolean }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      {on ? <Rect x={7} y={7} width={10} height={10} rx={2} fill={color} /> : (
        <>
          <Path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" fill={color} />
          <Path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke={color} strokeWidth={2} strokeLinecap="round" fill="none" />
        </>
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  field: { textAlignVertical: 'top', fontSize: fs.body, lineHeight: 26 },
  mic: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 20, height: 48, borderRadius: radius.pill, backgroundColor: colors.card },
  micOn: { backgroundColor: colors.ink },
  micText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  error: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.muted },
});
