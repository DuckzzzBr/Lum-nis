import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  LEGACY_PROGRESS_KEY,
  LEGACY_SETTINGS_KEY,
  SAVE_KEY,
  SAVE_VERSION,
  ImportError,
  clearSave,
  exportSave,
  importSave,
  loadSave,
  migrate,
  writeSave,
  type KeyValueStore,
} from '../src/storage/save.ts';

function memoryStore(init: Record<string, string> = {}): KeyValueStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(init));
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

describe('save', () => {
  it('starts fresh when nothing is stored', () => {
    const s = loadSave(memoryStore(), 30);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.settings).toEqual(DEFAULT_SETTINGS);
    expect(s.progress).toEqual({ unlocked: 0, done: [], cur: 0, stars: [] });
  });

  it('migrates the prototype keys and writes a v1 save', () => {
    const store = memoryStore({
      [LEGACY_SETTINGS_KEY]: JSON.stringify({ ...DEFAULT_SETTINGS, music: false, sfxVol: 30, cb: true }),
      [LEGACY_PROGRESS_KEY]: JSON.stringify({ unlocked: 4, done: [true, true, true, true], cur: 3 }),
    });
    const s = loadSave(store, 30);
    expect(s.settings.music).toBe(false);
    expect(s.settings.sfxVol).toBe(30);
    expect(s.settings.cb).toBe(true);
    expect(s.progress).toEqual({ unlocked: 4, done: [true, true, true, true], cur: 3, stars: [] });
    expect(JSON.parse(store.data.get(SAVE_KEY)!)).toEqual(s);
  });

  it('prefers the v1 save over the legacy keys', () => {
    const store = memoryStore({
      [SAVE_KEY]: JSON.stringify({
        version: 1,
        settings: { music: false },
        progress: { unlocked: 2, done: [true, true] },
      }),
      [LEGACY_PROGRESS_KEY]: JSON.stringify({ unlocked: 9 }),
    });
    expect(loadSave(store, 30).progress.unlocked).toBe(2);
  });

  it('survives corrupt data', () => {
    expect(loadSave(memoryStore({ [SAVE_KEY]: '{not json' }), 30).progress.unlocked).toBe(0);
    const s = migrate(
      {
        version: 1,
        settings: { musicVol: 'loud', bright: 999, music: 'yes' },
        progress: { unlocked: -3, done: 'x', cur: 50 },
      },
      30,
    );
    expect(s.settings.musicVol).toBe(DEFAULT_SETTINGS.musicVol);
    expect(s.settings.bright).toBe(130);
    expect(s.settings.music).toBe(true);
    expect(s.progress).toEqual({ unlocked: 0, done: [], cur: 0, stars: [] });
  });

  it('clamps progress to the number of levels', () => {
    const s = migrate({ version: 1, progress: { unlocked: 99, cur: 99, done: Array(40).fill(true) } }, 30);
    expect(s.progress.unlocked).toBe(29);
    expect(s.progress.cur).toBe(29);
    expect(s.progress.done).toHaveLength(30);
  });

  it('ignores saves from a newer version instead of guessing', () => {
    expect(migrate({ version: SAVE_VERSION + 1, progress: { unlocked: 5 } }, 30).progress.unlocked).toBe(0);
  });

  it('round-trips through write and load', () => {
    const store = memoryStore();
    const s = loadSave(store, 30);
    s.progress.done[0] = true;
    s.progress.unlocked = 1;
    s.settings.glow = 80;
    writeSave(store, s);
    expect(loadSave(store, 30)).toEqual(s);
  });

  it('keeps working when storage throws', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => {},
    };
    const s = loadSave(broken, 30);
    expect(() => writeSave(broken, s)).not.toThrow();
  });

  it('exports and imports a save (round trip), rejecting foreign or newer files', () => {
    const save = migrate(
      { version: 1, settings: { cb: true }, progress: { unlocked: 5, done: [true, true], stars: [3, 2] } },
      30,
    );
    const text = exportSave(save, new Date('2026-01-01T00:00:00Z'));
    expect(JSON.parse(text).app).toBe('luminis');
    expect(importSave(text, 30)).toEqual(save);
    expect(() => importSave('{"version":1}', 30)).toThrow(ImportError);
    expect(() => importSave('nope', 30)).toThrow(ImportError);
    expect(() => importSave(JSON.stringify({ app: 'luminis', version: 99 }), 30)).toThrow(/mais nova/);
  });

  it('clears every save key', () => {
    const store = memoryStore({ [SAVE_KEY]: '{}', [LEGACY_PROGRESS_KEY]: '{}', other: 'x' });
    clearSave(store);
    expect([...store.data.keys()]).toEqual(['other']);
  });
});
