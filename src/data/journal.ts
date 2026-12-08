import type { JournalWhen } from '../lib/ritual';

/** How you feel, checked in first: naming a feeling already lowers its intensity (affect labelling). */
export const MOODS = ['Heavy', 'Low', 'Okay', 'Good', 'Light'] as const;

export type Prompt = { q: string; hint: string; placeholder: string };

/**
 * Guided pages, short on purpose: three prompts, one per screen, each skippable. Morning sets the
 * day up (intention, one good thing ahead); evening closes the loop (what happened, what to put down,
 * proof you got closer) so thoughts don't follow you to bed.
 */
export function promptsFor(when: JournalWhen, goal?: string): Prompt[] {
  if (when === 'morning') {
    return [
      { q: "What's on your mind this morning?", hint: 'Write it out so it stops circling.', placeholder: "I keep thinking about…" },
      { q: 'What would make today a good day?', hint: 'One thing is enough.', placeholder: 'If I only do one thing, it is…' },
      { q: goal ? `How will you feel when "${goal}" is real?` : 'How do you want to feel today?', hint: 'Write it as if it already happened.', placeholder: 'I feel…' },
    ];
  }
  return [
    { q: 'What happened today that you want to remember?', hint: 'Big or tiny.', placeholder: 'Today I…' },
    { q: "What's still spinning? Leave it here.", hint: "It's on the page now. You can pick it up tomorrow if you need it.", placeholder: 'I keep replaying…' },
    { q: goal ? `One sign you got closer to "${goal}"` : 'One thing you did well today', hint: 'Proof, not perfection.', placeholder: 'I…' },
  ];
}

export const WHEN_LABEL: Record<JournalWhen, string> = { morning: 'Morning page', evening: 'Evening page' };
