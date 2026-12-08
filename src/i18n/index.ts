import { useOkio } from '../store/okio';
import { en, type Dict } from './en';
import { es } from './es';
import { fr } from './fr';
import { nl } from './nl';

export type Lang = 'en' | 'es' | 'fr' | 'nl';
export const LANGS: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'es', name: 'Español' },
  { id: 'fr', name: 'Français' },
  { id: 'nl', name: 'Nederlands' },
];
const DICTS: Record<Lang, Dict> = { en, es, fr, nl };

/** The phone's language if Okio speaks it, else English. */
export function deviceLang(): Lang {
  try {
    const tag = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase();
    const base = tag.slice(0, 2) as Lang;
    return base in DICTS ? base : 'en';
  } catch {
    return 'en';
  }
}

/** The language in use: the one chosen in Okio, else the phone's. */
export const currentLang = (): Lang => useOkio.getState().lang ?? deviceLang();

/** BCP-47 tag for dates and speech recognition. */
export const localeOf = (l: Lang) => ({ en: 'en-GB', es: 'es-ES', fr: 'fr-BE', nl: 'nl-BE' })[l];

export type Key = keyof Dict;
type Vars = Record<string, string | number>;

const fill = (s: string, v?: Vars) => (v ? s.replace(/\{(\w+)\}/g, (_, k) => (k in v ? String(v[k]) : `{${k}}`)) : s);

/** Translate outside React (notifications, data helpers). */
export function t(key: Key, vars?: Vars, lang: Lang = currentLang()): string {
  return fill(DICTS[lang][key] ?? en[key], vars);
}

/** Translate inside React: re-renders when the language changes. */
export function useT() {
  const lang = useOkio((s) => s.lang) ?? deviceLang();
  return Object.assign((key: Key, vars?: Vars) => t(key, vars, lang), { lang, locale: localeOf(lang) });
}
