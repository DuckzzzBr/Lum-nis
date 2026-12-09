import { afterEach, describe, expect, it } from 'vitest';
import { levelText, missingLevelTexts, resolveLocale, setLocale, t } from '../src/i18n/index.ts';
import { DICTIONARIES } from '../src/i18n/strings.ts';
import { levels } from '../src/data/index.ts';

afterEach(() => setLocale('pt-BR'));

describe('i18n', () => {
  it('picks Portuguese for pt-* browsers and English otherwise, unless forced', () => {
    expect(resolveLocale('auto', ['pt-BR', 'en'])).toBe('pt-BR');
    expect(resolveLocale('auto', ['pt-PT'])).toBe('pt-BR');
    expect(resolveLocale('auto', ['en-GB', 'pt-BR'])).toBe('en-US');
    expect(resolveLocale('auto', ['es'])).toBe('en-US');
    expect(resolveLocale('auto', [])).toBe('pt-BR');
    expect(resolveLocale('pt-BR', ['en-US'])).toBe('pt-BR');
  });

  it('interpolates placeholders', () => {
    expect(t('game.levelOf', { n: 3, total: 30 })).toBe('Fase 3 de 30');
    setLocale('en-US');
    expect(t('game.levelOf', { n: 3, total: 30 })).toBe('Level 3 of 30');
  });

  it('both dictionaries have the same keys, none empty, with the same placeholders', () => {
    const pt = DICTIONARIES['pt-BR'];
    const en = DICTIONARIES['en-US'];
    expect(Object.keys(en).sort()).toEqual(Object.keys(pt).sort());
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(pt) as (keyof typeof pt)[]) {
      expect(en[k].trim(), k).not.toBe('');
      expect(vars(en[k]), k).toEqual(vars(pt[k]));
    }
  });

  it('the ten tutorial levels have hand-written hints in both languages', () => {
    for (const lv of levels.slice(0, 10)) {
      expect(lv.hints, lv.id).toHaveLength(2);
      setLocale('en-US');
      expect(levelText(lv).hints, lv.id).toHaveLength(2);
      expect(levelText(lv).hints![0]).not.toBe(lv.hints![0]);
      setLocale('pt-BR');
    }
  });

  it('every level has an English name and description', () => {
    expect(
      missingLevelTexts(
        'en-US',
        levels.map((l) => l.id),
      ),
    ).toEqual([]);
    setLocale('en-US');
    expect(levelText(levels[0]!).name).toBe('First Mirrors');
    setLocale('pt-BR');
    expect(levelText(levels[0]!).name).toBe(levels[0]!.name);
  });
});
