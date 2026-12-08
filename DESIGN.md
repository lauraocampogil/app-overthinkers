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

## Product core: for overthinkers (decided 8 Dec)

- **Empty your head** (`app/unload.tsx`, the first card on Today): write or say what's spinning, one
  thought per line; sort each one (I can do something → today's small step · I want this → manifest it ·
  Not in my hands → Okio eats it); feed the worries to Okio; three breaths with the mantra.
- **Guided journal** (`app/page/[when].tsx`): mood first, then three prompts, one per screen, skippable.
  Type or talk (`components/VoiceInput.tsx`, expo-speech-recognition). Morning, evening or both,
  chosen in onboarding and in You; reminders follow that choice and open the page.
- **Progress** (Journal tab): days in a row, pages, words, a 4-week grid coloured by mood, every page.
- **Okio grows** (Finch-style): every worry it eats counts toward its next level. Nothing is shared.
  The only social act is sending a friend one calm breath (`lib/calm.ts`), with none of your words in it.
- **App Store checklist** (Colin Tam / App Review): billed price is the biggest price on the paywall,
  renewal terms under the button, Restore / Terms / Privacy, "Delete my data", clear permission texts.
