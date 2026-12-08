# Okio

**Write like your future self. Act like her.**

Okio is a journaling and manifestation app built around your alter ego. You name the woman you're becoming, pick her traits and the life she lives, and every day she leaves you a note. Three small rituals turn it into habits:

- **Morning**: write today as if it already happened (scripting), or your affirmation with 369 / 55×5 (write it once, tap for the rest).
- **Midday**: one small move she would make, ticked off right from Today.
- **Evening**: three good things, something good you noticed, and how you feel.

One ritual is enough for the day to count. Your Okio (a mascot unique to you) starts grey and gets a little more colour every day you show up; a full day makes it sparkle. Missing a day never makes it sad.

## Stack

Expo SDK 58 · expo-router · zustand (persisted with AsyncStorage) · reanimated · react-native-svg · expo-notifications (local, scheduled 14 days ahead in her voice) · expo-speech (listen to her note) · RevenueCat.

## Screens

| Route | What it is |
| --- | --- |
| `onboarding` | Name, age, her name, traits, areas, vision, method, reminders, her first note |
| `(tabs)/index` | Today: her note, affirmation, the three rituals, the 30-day board |
| `(tabs)/journal`, `entry/[date]` | Every day you wrote, newest first (only on the phone) |
| `(tabs)/vision` | Vision board: photos and sentences |
| `(tabs)/profile` | "Her": edit your alter ego, method, reminders, plan |
| `ritual/[slot]`, `note`, `celebrate`, `paywall` | Sheets |

Content and rules live in `src/data/manifest.ts` and `src/lib/ritual.ts` (tested in `src/lib/__tests__`).

## Run

```bash
npm install --legacy-peer-deps
npm run ios:free     # on your iPhone with a free Apple ID (no widget, local notifications only)
npx expo start --dev-client
```

Checks: `npx tsc --noEmit` and `npx vitest run`.

Okio is a reflection and habits journal, not a medical or psychological treatment.
