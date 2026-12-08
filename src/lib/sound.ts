import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { useEffect } from 'react';

import { currentLang, localeOf } from '../i18n';
import { useOkio } from '../store/okio';

/**
 * Okio's sounds: a soft rain-and-sea loop while your page is open (Headspace-style nature sound),
 * small sounds for what happens in the room, and Okio's voice reading its line out loud with the most
 * natural voice the phone has. Everything follows the "Sound" and "Okio's voice" switches in You.
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const SOURCES = {
  ambient: require('../../assets/sounds/ambient.m4a'),
  pop: require('../../assets/sounds/pop.m4a'),
  chime: require('../../assets/sounds/chime.m4a'),
  stamp: require('../../assets/sounds/stamp.m4a'),
};
/* eslint-enable @typescript-eslint/no-require-imports */
type Effect = 'pop' | 'chime' | 'stamp';

let modeSet = false;
async function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  // Plays even with the silent switch on, mixed politely with other apps' audio.
  await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

const effects: Partial<Record<Effect, AudioPlayer>> = {};
/** A small sound for something that happens in the room. */
export function play(name: Effect) {
  if (!useOkio.getState().sound) return;
  try {
    void ensureMode();
    const p = (effects[name] ??= createAudioPlayer(SOURCES[name]));
    p.volume = name === 'chime' ? 0.5 : 0.7;
    void p.seekTo(0);
    p.play();
  } catch {
    // Sound is a nicety; never break the page for it.
  }
}

/** The nature loop under your page: fades in when the page opens, fades out when it closes. */
export function useAmbient(active: boolean) {
  const on = useOkio((s) => s.sound);
  useEffect(() => {
    if (!active || !on) return;
    let player: AudioPlayer | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    try {
      void ensureMode();
      player = createAudioPlayer(SOURCES.ambient);
      player.loop = true;
      player.volume = 0;
      player.play();
      let v = 0;
      timer = setInterval(() => {
        v = Math.min(0.35, v + 0.02);
        if (player) player.volume = v;
        if (v >= 0.35 && timer) clearInterval(timer);
      }, 120);
    } catch {
      player = null;
    }
    return () => {
      if (timer) clearInterval(timer);
      try {
        player?.pause();
        player?.remove();
      } catch {
        // already gone
      }
    };
  }, [active, on]);
}

let bestVoice: { lang: string; id?: string } | null = null;
async function voiceFor(lang: string) {
  if (bestVoice?.lang === lang) return bestVoice.id;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const mine = voices.filter((v) => v.language?.toLowerCase().startsWith(lang));
    // The most natural voice installed: Premium, then Enhanced, then the default.
    const rank = (q?: string) => (q === 'Premium' ? 2 : q === 'Enhanced' ? 1 : 0);
    const pick = mine.sort((a, b) => rank(b.quality as string) - rank(a.quality as string))[0];
    bestVoice = { lang, id: pick?.identifier };
  } catch {
    bestVoice = { lang };
  }
  return bestVoice.id;
}

/** Okio says its line out loud, softly and a little slower than default. */
export async function okioSays(text: string) {
  if (!useOkio.getState().voice) return;
  const lang = currentLang();
  Speech.stop();
  const voice = await voiceFor(lang);
  Speech.speak(text.replace(/[“”«»"]/g, ''), { language: localeOf(lang), voice, rate: 0.92, pitch: 1.05 });
}
export const okioQuiet = () => Speech.stop();
