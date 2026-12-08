# Okio

Challenge app: join an arc (75 Hard/Medium/Soft, Monk Mode, Dopamine Detox, 5AM Club, Reading Arc, January Arc), alone, as a duo or in a squad, post daily photo proof and keep one shared streak. Your Okio (the mascot) starts every arc grey and lights up with each day you lock in, fully lit on the arc's last day (day 7 of a detox, day 75 of 75 Hard). It waits dimmer until today is locked in, gets tired when the streak is at risk, and keeps a sparkle for every arc you finish (`src/lib/mascot.ts`).

The widget shows Okio as still images per mood, swapped by the widget timeline (calm now, tired at 20:00 if the day isn't locked in, happy once it is), the same trick Duolingo uses. The app draws those images off-screen (`src/components/OkioSnapshot.tsx`).

> The previous Okio to-do app lives on the `okio-legacy` branch.

## Every rule is measured

| Rule | How Okio measures it |
|---|---|
| Steps, workouts (45 min, outdoors) | Apple Health / Health Connect (Samsung Health, Fitbit, Google Fit sync there) |
| Water | Health (smart bottles and water apps), or tap per glass; glasses logged in Okio are saved to Health |
| Read N pages | Camera photo of a page + a summary in your own words, checked by Okio's AI |
| Diet | Camera photo of each meal, checked against the arc's diet |
| Planning, learning, deep work, mindfulness | In-app focus timer that pauses when you leave the app |
| Wake-up | Camera photo, time-stamped, must be before the deadline |
| No social media, no alcohol… | Honour: you confirm, your squad sees it |

Photos come only from the camera (no gallery) and each one can prove one thing only (hashed). Logic: `src/lib/measure.ts`; Health: `src/lib/health.ts`.

### Turn on the AI checker

Without it, photo checks say "Counted, but not checked". To check for real:

```bash
supabase functions deploy verify-proof
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
```

and set `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env`. The function is in `supabase/functions/verify-proof`.

## See it right now in a browser

`npx expo start --web` opens the app in your browser (camera, widgets and payments are simulated or hidden there).

## Test it on your iPhone (fastest path)

Expo Go can't run this app (widgets, RevenueCat and the dev client are native), so use a development build once, then everything reloads live.

1. `npm install --legacy-peer-deps`
2. `cp .env.example .env` (keys are optional: without RevenueCat keys, purchases are simulated in dev)
3. Pick one:
   - **Free Apple ID (Personal Team), phone plugged in:** `npm run ios:free`. Builds "Okio Dev" without push notifications and the widget, which a free account can't sign. If signing refuses HealthKit too, run `NO_HEALTH=1 npm run ios:free`.
   - **Paid Apple Developer account, phone plugged in:** `npx expo run:ios --device`
   - **Without Xcode (cloud):** `npx eas-cli@latest init` (first time), then `npx eas-cli@latest build --profile development --platform ios` and install the QR link on your phone (register it first with `npx eas-cli@latest device:create`).
4. Then `npx expo start` and open the app: it connects to your dev server.

Free Apple ID: `expo run:ios` works with a Personal Team, but the widget needs an App Group (paid account). Store builds: `npx eas-cli@latest build --profile production` then `eas submit`.

## Landing

`web/` is the Okio landing (static, deploy on Vercel or Netlify with `web` as root). Setup for Stripe and the waitlist: `web/README.md`, SQL in `web/arc_waitlist.sql`.


Join an arc (75 Hard, Monk Mode, Dopamine Detox…), prove it daily with a photo, and lock in with your squad.
Expo + Supabase + RevenueCat, same stack and conventions as Okio.

## Run it

```bash
npm install --legacy-peer-deps
cp .env.example .env          # fill in Supabase and RevenueCat keys when you have them
npx expo run:ios --device     # widgets and the camera need a development build, not Expo Go
```

`npm run typecheck` and `npm test` (arc logic: days, streaks, missed days, rewards).

## What is in v0.1

| Screen | File | Notes |
|---|---|---|
| Onboarding | `src/app/onboarding.tsx` | Name → arc → solo/duo/squad → your board and rules, then the paywall (value before money) |
| Today | `src/app/index.tsx` | Ring, 75-day board, mission of the day, rules with "Next", camera proof, missed-day card |
| Arcs | `src/app/arcs.tsx`, `src/app/arc/[id].tsx` | 8 arcs with their real rules; join solo, duo or squad |
| Squad | `src/app/squad.tsx` | Shared streak, who is done, nudge, invite link (share sheet) |
| Celebration | `src/app/celebrate.tsx` | Confetti, haptics, variable reward, next actions |
| Profile | `src/app/profile.tsx` | Stats, arc album (one photo per day), badges, freezes |
| Notifications | `src/app/notifications.tsx` | Copy that speaks to the feeling, per-type toggles |
| Paywall | `src/app/paywall.tsx` + `src/lib/purchases.ts` | RevenueCat; simulated in dev without keys |
| Widget | `src/widgets/ArcWidget.tsx` + `src/lib/widget.ts` | Small, medium (tick rules), Lock Screen |

State lives on the phone (`src/store/arc.ts`, zustand + AsyncStorage). The Supabase schema for accounts, squads,
logs and proof photos is in `supabase/migrations`.

## Next (v0.2)

1. Sign in with Apple / Google (copy `lib/auth.ts` from Okio) and sync runs, logs and squads to Supabase.
2. Upload proofs to the `proofs` bucket; real squad feed and nudges (Supabase realtime + push).
3. Schedule the four notifications (`expo-notifications`) from the times in Notifications.
4. Arc Reveal share card (day 1 vs today) with `react-native-view-shot`.
5. AI proof check (Okio's `verify-proof` edge function).
6. Night lock for squads with `react-native-device-activity` (Okio's `targets/`).

## v0.2 — what we took from Opal and Finch

| Mechanic | From | Where |
|---|---|---|
| Arc Score (0–100 daily) | Opal Focus Score | Today stats row, widget |
| Screen-time question → "years on your phone" projection before the paywall | Opal onboarding | `onboarding.tsx` steps 4–5 |
| Trial timeline (today / reminder / charge), 7-day yearly trial, "Continue with the free plan" | Opal / Blinkist paywall | `paywall.tsx` |
| Milestone gems (Spark → Diamond) | Opal gems | celebrate + profile |
| Guest pass (14 days Pro gift) | Opal Guest Pass | `squad.tsx` |
| Rank that grows with every locked day (Rookie → Legend) | Finch's pet growing up | Today, profile, widget |
| Embers soft currency, earned per step | Finch rainbow stones | store `commit()` |
| Shop: board themes + streak freezes | Finch cosmetics | `shop.tsx` |
| Two daily side quests | Finch daily goals | Today |

Logic lives in `src/lib/progression.ts` (tested in `__tests__/progression.test.ts`).
