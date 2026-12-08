# Okio design system

The one source of truth for how Okio looks and behaves. Read it before building or changing any
screen, and check your work against it. Tokens live in `src/theme.ts`, components in
`src/components/ui.tsx` and `src/components/goal.tsx`. Owner: Laura.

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

## Hero screens (the quality bar)

New screens borrow from these three:
1. **Today**: aurora, mantra card (hero gradient, mascot, overline, 28 title), one featured ritual
   (gradient-bordered white card), goals carousel, affirmation card, 30-day board.
2. **An onboarding question**: progress bar, title 28, 3 option rows, black button at the bottom.
3. **Paywall**: compact hero gradient with mascot, 2 plan cards (yearly pre-selected), timeline,
   3 one-line perks, black button, "No payment due now", text link for free.

## Components

- **PrimaryButton**: pill, 56 high, ink fill, white SemiBold 17. One per screen. Disabled = 40% opacity.
- **OptionRow**: card fill, radius md, min 56 high, SemiBold 17, round check on the right. Selected = ink
  fill, white text, white check.
- **Text link**: SemiBold 15, `okio.blue`, centered under the options.
- **Chip**: pill, 44 high, card fill; selected = ink. Only for pickers with more than 3 short options.
- **OkioGradient card**: radius lg, padding 20 to 24, white text, overline at `onGradient.soft`.
- **GoalCard**: `okio.soft` gradient, radius lg, overline area, SemiBold title, affirmation in deep.
- **Field**: card fill, radius md, 56 min height, Regular 17; focused or custom = 1.5 ink border.
- **Ambient**: aurora gradient behind every main screen and sheet.
- **TabBar**: floating black pill, 4 tabs, white active, grey inactive, no colours.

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
