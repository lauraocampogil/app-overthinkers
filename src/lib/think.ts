import type { ThoughtKind } from './ritual';

/**
 * Okio's "thinking": a first guess at where a thought belongs, so Okio can propose instead of asking.
 * Simple patterns in the four languages Okio speaks; the person always confirms or changes it.
 * - Worries ("what if…", fear, future maybes) → Okio keeps them (worry postponement).
 * - Tasks ("I need to call…") → a possible step.
 * - Wishes ("I want…") → something to work toward.
 */
const WANT = /\b(i want|i wish|i'?d love|i hope|quiero|ojal[aá]|me gustar[ií]a|je veux|j'?aimerais|j'?esp[eè]re|ik wil|ik zou graag|ik hoop)\b/i;
const WORRY = /(what if|\bwhat'?s if\b|\bafraid\b|\bscared\b|\bworr(y|ied)\b|\bnervous\b|\bmaybe (they|she|he|i)\b|\bthey (think|hate)\b|\bwill never\b|y si\b|\bmiedo\b|\bme preocupa|\bseguro que\b|\bnunca voy\b|et si\b|\bpeur\b|\binqui[eè]t|\bstress|wat als\b|\bbang\b|\bzorgen\b|\bstel dat\b)/i;
const TASK = /\b(i need to|i have to|i must|i should|need to|have to|call|email|send|buy|book|pay|finish|clean|reply|tengo que|debo|necesito|llamar|enviar|mandar|comprar|pagar|terminar|limpiar|responder|je dois|il faut|appeler|envoyer|acheter|payer|finir|r[ée]pondre|ik moet|bellen|sturen|mailen|kopen|betalen|afmaken|opruimen|antwoorden)\b/i;

export function guessKind(text: string): ThoughtKind {
  if (WANT.test(text)) return 'want';
  if (WORRY.test(text)) return 'let';
  if (TASK.test(text)) return 'act';
  // For an overthinker, what keeps spinning is most often a worry.
  return 'let';
}
