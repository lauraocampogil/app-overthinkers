import { describe, expect, it } from 'vitest';

import { kitOf, isUnsafeGoal, moveFor, suggestAffirmations, suggestMantras, type Goal } from '../../data/manifest';
import { t } from '../../i18n';
import { en } from '../../i18n/en';
import { es } from '../../i18n/es';
import { fr } from '../../i18n/fr';
import { nl } from '../../i18n/nl';
import { dayDone, dueWorries, journalDone, journalStats, okioLevel, pageForNow, streak, worryStats, type Entry, type Worry } from '../ritual';

const goal = (p: Partial<Goal> = {}): Goal => ({ id: 'g1', area: 'career', text: 'Find a job I love', affirmations: ['a'], createdAt: '2026-12-01', ...p });

describe('your page', () => {
  it('a page counts once you named a feeling or wrote something', () => {
    expect(journalDone({ journal: { morning: {} } })).toBe(false);
    expect(journalDone({ journal: { morning: { feeling: 'anxious' } } })).toBe(true);
    expect(journalDone({ journal: { evening: { tomorrow: 'Call the bank' } } }, 'evening')).toBe(true);
    expect(journalDone({ journal: { evening: { tomorrow: 'x' } } }, 'morning')).toBe(false);
  });

  it('one page makes the day count; older rituals still count', () => {
    expect(dayDone({ journal: { evening: { good: 'Walk' } } })).toBe(true);
    expect(dayDone({ midday: { done: true } })).toBe(true);
    expect(dayDone({})).toBe(false);
  });

  it('morning page until 15:00, evening after', () => {
    expect(pageForNow(9)).toBe('morning');
    expect(pageForNow(15)).toBe('evening');
  });

  it('counts days in a row, pages and words', () => {
    const entries: Record<string, Entry> = {
      '2026-12-06': { journal: { evening: { feeling: 'calm', tomorrow: 'Call the bank at nine' } }, done: true },
      '2026-12-07': { journal: { morning: { feeling: 'tired' }, evening: { good: 'Nice walk' } }, done: true },
    };
    const st = journalStats(entries, '2026-12-08');
    expect(st.run).toBe(2);
    expect(st.pages).toBe(3);
    expect(st.words).toBe(7);
    expect(streak(entries, '2026-12-08')).toBe(2);
  });
});

describe('worries Okio keeps', () => {
  const w: Worry[] = [
    { id: '1', text: 'Fail the exam', keptOn: '2026-12-01', askOn: '2026-12-04', outcome: 'no' },
    { id: '2', text: 'They hate me', keptOn: '2026-12-02', askOn: '2026-12-05', outcome: 'better' },
    { id: '3', text: 'Late rent', keptOn: '2026-12-03', askOn: '2026-12-06', outcome: 'yes' },
    { id: '4', text: 'Boss angry', keptOn: '2026-12-07', askOn: '2026-12-10' },
  ];
  it('asks about a worry only once its day has come', () => {
    expect(dueWorries(w, '2026-12-08').map((x) => x.id)).toEqual([]);
    expect(dueWorries(w, '2026-12-10').map((x) => x.id)).toEqual(['4']);
  });
  it('"better than I feared" counts as not happening the way you feared', () => {
    expect(worryStats(w)).toEqual({ kept: 4, checked: 3, didnt: 2, waiting: 1 });
  });
});

describe('Okio', () => {
  it('levels take a little more each time', () => {
    expect(okioLevel(0).level).toBe(1);
    expect(okioLevel(3).level).toBe(2);
    expect(okioLevel(8).level).toBe(3);
  });
});

describe('content', () => {
  it('every language has every UI string, none empty', () => {
    for (const d of [es, fr, nl]) {
      for (const k of Object.keys(en)) expect((d as Record<string, string>)[k]?.trim().length, k).toBeGreaterThan(0);
    }
  });
  it('translations are real (not copies of English)', () => {
    for (const d of [es, fr, nl]) expect(d['page.feel']).not.toBe(en['page.feel']);
  });
  it('fills variables', () => {
    expect(t('today.proof', { didnt: 9, checked: 10 }, 'en')).toBe('9 of 10 worries didn’t happen.');
    expect(t('today.proof', { didnt: 9, checked: 10 }, 'es')).toContain('9');
  });
  it('kits exist in every language, with believable affirmations first', () => {
    for (const l of ['en', 'es', 'fr', 'nl'] as const) {
      const k = kitOf('calm', l);
      expect(k.gentle.length).toBe(3);
      expect(k.mantras.length).toBeGreaterThan(0);
    }
    expect(suggestAffirmations('career', false)).toHaveLength(3);
    expect(suggestMantras('calm')).toHaveLength(3);
  });
  it('uses your own step first', () => {
    expect(moveFor(goal({ step: 'Email Sam' }), 0)).toBe('Email Sam');
  });
  it('never turns weight into a goal, in any language', () => {
    expect(isUnsafeGoal('lose weight before summer')).toBe(true);
    expect(isUnsafeGoal('adelgazar 5 kilos')).toBe(true);
    expect(isUnsafeGoal('perdre du poids')).toBe(true);
    expect(isUnsafeGoal('afvallen')).toBe(true);
    expect(isUnsafeGoal('feel strong')).toBe(false);
  });
});

import { guessKind } from '../think';

describe('Okio sorts thoughts', () => {
  it('guesses worries, steps and wishes in every language', () => {
    expect(guessKind('What if I fail the exam')).toBe('let');
    expect(guessKind('I need to call the bank')).toBe('act');
    expect(guessKind('I want to feel calmer')).toBe('want');
    expect(guessKind('¿Y si se enfada conmigo?')).toBe('let');
    expect(guessKind('Tengo que enviar el informe')).toBe('act');
    expect(guessKind('Quiero dormir mejor')).toBe('want');
    expect(guessKind('Et si je rate tout')).toBe('let');
    expect(guessKind('Je dois appeler maman')).toBe('act');
    expect(guessKind('Wat als ze boos is')).toBe('let');
    expect(guessKind('Ik moet de huur betalen')).toBe('act');
    expect(guessKind('She didn’t text back')).toBe('let');
  });
});
