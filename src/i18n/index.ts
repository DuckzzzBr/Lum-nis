/** Tiny i18n: one active locale, `t(key, vars)`, and level text lookups. No DOM here. */
import enLevels from '../data/i18n/en-US.json';
import { DICTIONARIES, LOCALES, type Locale, type MessageKey } from './strings.ts';

export { LOCALES, type Locale, type MessageKey };

/** 'auto' follows the browser; anything else forces a locale. */
export type LanguageSetting = 'auto' | Locale;

export interface LevelText {
  name: string;
  info: string;
  hints?: readonly [string, string];
}

const LEVEL_TEXT: Partial<Record<Locale, Readonly<Record<string, LevelText>>>> = {
  'en-US': enLevels as unknown as Record<string, LevelText>,
};

let current: Locale = 'pt-BR';

/** Portuguese for any pt-* browser language, English otherwise. */
export function resolveLocale(setting: LanguageSetting, browser: readonly string[]): Locale {
  if (setting !== 'auto') return setting;
  const first = (browser[0] ?? 'pt-BR').toLowerCase();
  return first.startsWith('pt') ? 'pt-BR' : 'en-US';
}

export function setLocale(l: Locale): void {
  current = l;
}

export function getLocale(): Locale {
  return current;
}

export function t(key: MessageKey, vars: Readonly<Record<string, string | number>> = {}): string {
  const text = DICTIONARIES[current][key] ?? DICTIONARIES['pt-BR'][key];
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** A level's name/info/hints in the current locale (falls back to the level file's pt-BR text). */
export function levelText(level: {
  id: string;
  name: string;
  info: string;
  hints?: readonly [string, string];
}): LevelText {
  const tr = LEVEL_TEXT[current]?.[level.id];
  return tr ? { ...tr, hints: tr.hints ?? (current === 'pt-BR' ? level.hints : undefined) } : level;
}

/** Level ids that have no translation for a locale (used by tests). */
export function missingLevelTexts(locale: Locale, ids: readonly string[]): string[] {
  if (locale === 'pt-BR') return [];
  const table = LEVEL_TEXT[locale] ?? {};
  return ids.filter((id) => !table[id]?.name || !table[id]?.info);
}
