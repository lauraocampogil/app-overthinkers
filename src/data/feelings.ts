import type { Key } from '../i18n';
import { colors, okio } from '../theme';

/**
 * Feelings as words, not a 1–5 slider: naming the emotion is what calms it (affect labelling,
 * Lieberman et al. 2007). Nine, from heavy to light; each has the colour it shows in the journal grid.
 */
export const FEELINGS: { id: string; key: Key; color: string }[] = [
  { id: 'anxious', key: 'feel.anxious', color: okio.role.close },
  { id: 'overwhelmed', key: 'feel.overwhelmed', color: okio.role.close },
  { id: 'frustrated', key: 'feel.frustrated', color: okio.role.close },
  { id: 'sad', key: 'feel.sad', color: okio.role.manifest },
  { id: 'tired', key: 'feel.tired', color: okio.role.manifest },
  { id: 'okay', key: 'feel.okay', color: colors.cardDeep },
  { id: 'calm', key: 'feel.calm', color: okio.role.act },
  { id: 'hopeful', key: 'feel.hopeful', color: okio.role.you },
  { id: 'happy', key: 'feel.happy', color: okio.role.you },
];
export const feelingById = (id?: string) => FEELINGS.find((f) => f.id === id);
