# Okio design system

The one source of truth for how Okio looks and behaves. Read it before building or changing any
screen, and check your work against it. Tokens live in `src/theme.ts`, components in
`src/components/ui.tsx` and `src/components/goal.tsx`. Owner: Laura.

## Visual direction (decided 8 Dec, from Laura's references)

Bold, worked-on, never pale. Like the best wellness and productivity apps:
- **Light grey canvas** (`bg #F2F2F4`) with **white cards** (`card`) for inputs, rows and lists.
- **Solid, saturated colour blocks** in Okio's palette (violet hero, sky, pink, lilac) with **black
  text** on them. No gradients anywhere, no pale tints, no aurora.
- **Nothing behind Okio, ever**: no halo, glow, circle, block or sparkles. Okio stands on the grey
  canvas on its own (top-right of Today's header, above the paywall and reveal blocks, on top of the
  records stack).
- **No wave styles**: no wobbly edges, no wave patterns. Colour blocks are clean rounded rectangles
  (`BlobBlock` with zero wobble) with stars, rings or hatching inside.
- **Every colour block has a pattern** (`components/pattern.tsx`): sparkle stars, rings, diagonal
  hatching, chosen by the block's colour role, at low opacity, clipped to the block.
- **Big numbers as design** (days worked on, stacked records on You, the trial day).
- **Black for contrast**: primary buttons, the mantra card on Goals, the active day, the nav pill;
  links are black and underlined.
- **Nav**: black pill, 264 wide, 64 high, icons only; the active tab sits in a white circle.

## Air and meaning (decided 8 Dec)

- **Space**: 32 between sections (40 on You), 24 inside colour blocks, 28 in the mantra block.
  When a screen feels full, remove something; never shrink the spacing.
- **Every colour has a reason** (`okio.role`): violet = you and your mantra · lilac = manifesting ·
  sky = acting (your move) · pink = closing the day (gratitude, signs). A ritual keeps its colour
  everywhere; a goal takes the colour of its area. Black and white do the rest.
- **Patterns are part of the system, one per role** (`okio.rolePattern`, applied automatically by
  `BlobBlock`): violet = sparkle stars · lilac = rings · sky = diagonal hatching · pink = sparkle stars ·
  black = white stars. Every colour block has its pattern; no waves.
- **Today shows only**: Okio and the greeting, the mantra, the week, your minute, your goals (and the
  backup-plan row when it's due). Nothing is repeated on the same screen.

## Point of view (the one idea)

**You fill with colour as you show up.** Okio itself starts soft and greyish and gains its colours
with every day you show up this cycle, reaching full colour on day 30 (the app's blocks stay bold). Every screen honours that idea:
the celebration says Okio got more colour, achieved goals make it sparkle, the paywall shows the
full-colour version of what's ahead.

**Function matches the goal.** An affirmation is felt, not tapped: each repetition is one breath
(2s in, 2s out). A manifestation is sealed, not saved: press and hold. Small ceremonies, never chores.

**The day has a clock.** The note from your future self opens at the morning time and a new one comes
tomorrow; the affirmation and the move change every day. Something is always waiting, without guilt.

## The feel

**Calm, but premium.** A manifestation app should lower the heart rate: white space, soft light,
slow motion, few words. Premium comes from restraint and consistency: one type family, a short
scale, exact spacing, one accent family, nothing added "just because".

**Hick's law.** Every screen has one job and one primary action.
- At most 3 options visible (6 for an area picker, the rest behind "More").
- One black primary button per screen. Secondary actions are blue text links.
- Copy: a title of 3 to 8 words, at most one line under it. No paragraphs.
- Your-own-words inputs sit behind a "Write my own" link.

**Voice.** English, gender-neutral (never she/her), warm, short. Never guilt, never promise outcomes,
nothing about weight.

## Tokens (no other values)

| Token | Values |
|---|---|
| Type `fs` | label 11 · caption 13 · small 15 · body 17 · heading 22 · title 28 · display 34 · number 48 |
| Font | Geist only: Regular body, Medium labels, SemiBold titles and buttons |
| Tracking | titles −0.6 to −1.3 · labels/overlines +1.4 uppercase |
| Radius | xs 8 · sm 12 · md 20 · lg 28 · pill 999 (also circles) |
| Space | 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 · screen gutter 20 |
| Base colours | bg #FFF · card #F4F4F4 · line #E6E6E6 · ink #0A0A0A · muted #6E6E6E · faint #A6A6A6 · danger |
| Okio colours | sky · blue · violet · lilac · pink · deep (text on tints) · mist (tint background) |
| Gradients | `okio.hero` (mantra, paywall) · `okio.soft` (cards) · `okio.aurora` (screen background) |
| On gradient | `onGradient.text / soft / glass / panel` |
| Motion | enter 500ms fade-up · quick 250ms · Okio breathes ~4s · springs only on small taps |

Colour comes from Okio's palette as soft gradients. Never flat pink, never neon, never a colour that
is not in the table.

## Text hierarchy (strict)

| Use | Style |
|---|---|
| Tab screen title (Today, Goals, Journal), onboarding question, paywall pre-screens | title 28 |
| Sheet titles, goal title, mantra, card titles, names | heading 22 |
| Section titles | 20 SemiBold (`section`) |
| Body / options | body 17 · secondary small 15 · meta caption 13 · overline 11 caps |
| Numbers only | number 48 (breath counter, trial day) |

Nothing is ever bigger than 28 except a number. If a title wraps to three lines, shorten the copy.

## Hero screens (the quality bar)

New screens borrow from these three:
1. **Today**: aurora, greeting (28), Okio on its halo with the mantra centred (heading 22), the note
   pill, one featured ritual (white card, lilac border), goals carousel, affirmation card, 30-day board.
2. **An onboarding question**: progress bar, title 28, 3 option rows, black button at the bottom.
3. **Paywall**: Okio on its halo with the headline (heading 22), 2 plan cards (yearly pre-selected), timeline,
   3 one-line perks, black button, "No payment due now", text link for free.

## Components

- **PrimaryButton**: pill, 56 high, ink fill, white SemiBold 17. One per screen. Disabled = 40% opacity.
- **OptionRow**: card fill, radius md, min 56 high, SemiBold 17, round check on the right. Selected = ink
  fill, white text, white check.
- **Text link**: SemiBold 15, `okio.blue`, centered under the options.
- **Chip**: pill, 44 high, card fill; selected = ink. Only for pickers with more than 3 short options.
- **Glow**: the mascot always sits on a soft radial halo of Okio's colours on white, never on a
  gradient card (a mascot on a gradient box looks generic). The halo blooms with progress.
- **Gradients**: only where there is no mascot and no long text: the breath circle, the hold-to-seal
  fill. Cards are white or `card` grey; highlights use a 1.5 `lilac` border.
- **GoalCard**: `card` grey, radius lg, overline area, SemiBold title, affirmation in deep.
- **Field**: card fill, radius md, 56 min height, Regular 17; focused or custom = 1.5 ink border.
- **Ambient**: aurora gradient behind every main screen and sheet.
- **TabBar**: floating black pill (radius pill), 300 wide, 8 vertical padding, 24 icons, 11 labels, white active, grey inactive, no colours.

## States (where premium is proven)

Every flow must answer three questions: what just happened, can I take it back, what do I do next.
- Feedback: every tap has a pressed state and a haptic; saves confirm (toast, seal, celebration).
- Undo: ticking a move shows "Move done · Undo" for 4 seconds.
- Empty: every list has a warm first-time state with one action (goals, journal, signs).
- Off: reminders allowed in the app but blocked by the phone show a card that opens Settings.
- Errors: a failed purchase says nothing was charged and offers Try again and Restore.
- Voice: greetings by time of day ("Morning, Laura."), short and human, never generic.

## Before anything ships (the gate)

1. Can a part we already have do this exactly as it is? Use it.
2. If not, can one stretch (a new size or state)? Add it to that part's spec above.
3. Only if neither works, and it earns its place, does it become a new part, with its own spec here.

Experiments (new paywalls, onboarding variants) can be built fast anywhere, but they only enter the
app through this gate. Check after every change: `npx tsc --noEmit`, `npx vitest run`, and no literal
font size, radius or colour outside `theme.ts`:

```bash
grep -rnE "fontSize: [0-9]|'#[0-9A-Fa-f]{3,8}'" src/app src/components --include=*.tsx | grep -v Mascot
```

## Product: one practice, your page (decided 8 Dec, v3)

Okio has **one** daily practice: your page (morning, evening or both), about 3 minutes, one question
per screen. Every step is there because a study says it helps:
- **Name the feeling** with a word (affect labelling, Lieberman 2007), not a 1–5 slider.
- **Morning:** empty your head → sort each thought (I can do something / not in my hands / I want this)
  → one step **and when** (implementation intentions, Gollwitzer) → Okio keeps the worries → 3 breaths.
- **Evening:** did the kept worries happen? (worry outcome journal: 91% don't, LaFreniere & Newman 2020)
  → what's left for tomorrow, specific (Scullin 2018: faster sleep than writing what you did)
  → one good thing → 3 breaths.
- **Worry postponement:** "not in my hands" = Okio keeps it 3 days, then asks (Dippel et al. 2024).
- No "why" prompts: they feed rumination; "how/what/when" cuts it (Watkins).

**Today is almost empty:** greeting, name, Okio (tap → note from your future self), mantra, one big
button for the page; below it only today's step and "X of Y worries didn't happen".

**Free forever:** the journal. Pro: more goals, audio note, morning + evening reminders. One
notification a day, no streak guilt (top complaints in journaling app reviews).

**Languages:** English, Spanish, French, Dutch (`src/i18n`, content in `src/data/content`), chosen in
onboarding and in You, default = phone. Gender-neutral copy in every language.

**Onboarding:** a chat with Okio (Stella-style): Okio types each message, soft haptic per message and
choice, answers fade in after it speaks. Language → name → age → why you're here (Okio answers with a
fact) → goal (tap an example or write) → affirmation → mantra → when → time → reminder → ready.

## Okio does everything (decided 8 Dec, v4)

Everything happens by talking to Okio:
- **Today** is Okio speaking to you (a bubble beside it) and one button: "Talk to Okio".
- **Your page is a chat** (`app/page/[when].tsx`, `components/chat.tsx`): Okio types each message
  (soft haptic), you answer with quick replies or by writing / talking (mic in the composer), one
  thought per message. Okio reflects your feeling, **sorts each thought itself** (`lib/think.ts`
  guesses worry / step / wish in EN, ES, FR, NL; you confirm with one tap or change it), sets your
  step and when, keeps the worries, asks days later if they happened, holds tomorrow's list, and
  breathes with you before closing the page.

## Okio's room (decided 8 Dec, v5) — replaces the chat

A chat thread looked like ChatGPT. Okio is a character, not a chatbot:
- **Room** (`components/scene.tsx`): one solid colour that follows the day (sky → lilac → violet) with
  Okio's stars. Okio stands in the middle and says **one line, like a subtitle**: no history, no bubbles.
- **You answer by touching things**: feeling pebbles; thoughts become **clouds**; Okio sorts each one
  toward **its pocket** (worries it keeps), **Today** (your step) or **your goals** (wishes), its guess
  outlined; Okio gulps when it pockets a worry.
- **Manifest** (morning): your goal and affirmation; write it as if it happened → **a star** in Okio's sky
  (counts on the goal card).
- **Evening**: Okio pulls a kept worry from its pocket; "didn't happen" gets a **stamp** and a pebble in
  the **proof jar**; tomorrow's things become **paper slips** Okio holds; a good thing becomes a star.
- **Okio breathes**: it grows (4 s) and shrinks (6 s) three times, you breathe with it.
- **Journal** = Okio's collection (proof jar + sky). **Goals** = Okio's sky (stars per goal, wishes Okio
  caught → one tap to make them goals). **Today** = the room, one line from Okio, one button.

## Aura, sound and motion (decided 8 Dec, v6)

- **Aura** (`components/Aura.tsx`) replaces the solid room on Okio's screens (Today's top, your page):
  the drifting mesh gradient from Okio's old voice screen, in **this person's Okio colours**, under
  frosted glass. It swells with your voice while you talk (speech volume) and while Okio breathes.
- **Glass** tokens (`theme.glass`): sheets, cards and inputs on the aura are frosted white
  (sheet 62%, card 78%, blur 50). Never a solid grey sheet on the aura.
- **Okio speaks**: each line appears word by word and is read out loud with the most natural voice on the
  phone (Premium → Enhanced → default), rate 0.92 (`lib/sound.ts`). Switch in You.
- **Nature sound**: a soft rain-and-sea loop fades in under your page (`assets/sounds`, generated, no
  licence issues); small sounds: pop (worry into Okio's pocket), stamp (didn't happen), chime (star).
- **Motion with meaning**: clouds fly to the tile you choose and shrink; Okio gulps a worry; a pebble
  arcs from the stamped worry into the proof jar; stars pop in and twinkle; Okio grows 4 s / shrinks 6 s.

## Night sky (decided 8 Dec, v7)

The pastel pink-lilac aura looked like Stella. Okio's aura is now the **same night sky for everyone**
(`theme.night`): deep indigo base, electric blue / violet / cyan glows, a few twinkling stars, **white
text** on it. Interaction sheets stay frosted light glass for contrast. Each person's Okio keeps its own
colours and pops against the night. Used on Today's top, your page and the journal's collection.

## Cool pastels (decided 8 Dec, v8) — replaces the night sky

Laura: it has to stay pastel. Okio's aura is **cool pastels from Okio itself** (`theme.night`, kept as the
token name): sky #8ECDFF, periwinkle #A9B6FF, mint #9FE3CF, lavender #C9B8FF, soft blue #7FB4FF over a
pale sky/lavender/mint base, light frosted glass, **ink text**. **No pink or peach in the aura** (that is
Stella's palette); pink stays only in Okio's body and small accents (the worry pocket, the stamp).
