/**
 * Versioned save data. Everything persistent goes through here.
 *
 * v1 (this version) replaces the prototype's two unversioned keys
 * ("luminis-settings" and "luminis-progress"), which are migrated on first load.
 * To change the format: bump SAVE_VERSION, add a step to MIGRATIONS, add a test.
 */

export interface Settings {
  music: boolean;
  musicVol: number;
  sfx: boolean;
  sfxVol: number;
  bright: number;
  glow: number;
  calm: boolean;
  cb: boolean;
  vib: boolean;
  /** 'auto' follows the browser language. */
  lang: 'auto' | 'pt-BR' | 'en-US';
}

export interface Progress {
  /** Highest level index the player may enter. */
  unlocked: number;
  /** done[i] is true once level i has been completed. */
  done: boolean[];
  /** Level index Newton stands on in the map. */
  cur: number;
  /** Best stars (0-3) per level. Added within v1: missing means none yet. */
  stars: number[];
}

export interface SaveData {
  version: typeof SAVE_VERSION;
  settings: Settings;
  progress: Progress;
}

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'luminis-save';
export const LEGACY_SETTINGS_KEY = 'luminis-settings';
export const LEGACY_PROGRESS_KEY = 'luminis-progress';

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  music: true,
  musicVol: 55,
  sfx: true,
  sfxVol: 70,
  bright: 100,
  glow: 100,
  calm: false,
  cb: false,
  vib: true,
  lang: 'auto',
};

export const freshSave = (): SaveData => ({
  version: SAVE_VERSION,
  settings: { ...DEFAULT_SETTINGS },
  progress: { unlocked: 0, done: [], cur: 0, stars: [] },
});

/** Minimal storage interface so tests can pass a Map-backed fake. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : fallback;
}

/** Keep only known settings with sane values; unknown or broken fields fall back to defaults. */
export function sanitizeSettings(raw: unknown): Settings {
  const s = { ...DEFAULT_SETTINGS };
  if (!isObj(raw)) return s;
  for (const k of ['music', 'sfx', 'calm', 'cb', 'vib'] as const)
    if (typeof raw[k] === 'boolean') s[k] = raw[k];
  s.musicVol = clampInt(raw.musicVol, 0, 100, s.musicVol);
  s.sfxVol = clampInt(raw.sfxVol, 0, 100, s.sfxVol);
  s.bright = clampInt(raw.bright, 60, 130, s.bright);
  s.glow = clampInt(raw.glow, 20, 150, s.glow);
  if (raw.lang === 'pt-BR' || raw.lang === 'en-US' || raw.lang === 'auto') s.lang = raw.lang;
  return s;
}

export function sanitizeProgress(raw: unknown, levelCount: number): Progress {
  const p: Progress = { unlocked: 0, done: [], cur: 0, stars: [] };
  if (!isObj(raw)) return p;
  const last = Math.max(0, levelCount - 1);
  if (Array.isArray(raw.done)) p.done = raw.done.slice(0, levelCount).map((d) => d === true);
  p.unlocked = clampInt(raw.unlocked, 0, last, 0);
  p.cur = clampInt(raw.cur, 0, p.unlocked, 0);
  if (Array.isArray(raw.stars)) p.stars = raw.stars.slice(0, levelCount).map((v) => clampInt(v, 0, 3, 0));
  return p;
}

type Migration = (old: Record<string, unknown>) => Record<string, unknown>;
/** MIGRATIONS[n] turns a version-n save into version n+1. */
const MIGRATIONS: Record<number, Migration> = {};

/** Parse whatever is stored (any version, or nothing) into a valid current save. */
export function migrate(raw: unknown, levelCount: number): SaveData {
  if (!isObj(raw)) return freshSave();
  let data = raw;
  let version = typeof data.version === 'number' ? data.version : 0;
  if (version > SAVE_VERSION) return freshSave(); // written by a newer game; do not guess
  while (version < SAVE_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) break;
    data = step(data);
    version++;
  }
  return {
    version: SAVE_VERSION,
    settings: sanitizeSettings(data.settings),
    progress: sanitizeProgress(data.progress, levelCount),
  };
}

function parse(text: string | null): unknown {
  if (text == null) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Load the save, migrating the prototype's two keys if no v1 save exists yet. */
export function loadSave(store: KeyValueStore, levelCount: number): SaveData {
  const current = parse(safeGet(store, SAVE_KEY));
  if (current !== undefined) return migrate(current, levelCount);
  const settings = parse(safeGet(store, LEGACY_SETTINGS_KEY));
  const progress = parse(safeGet(store, LEGACY_PROGRESS_KEY));
  if (settings === undefined && progress === undefined) return freshSave();
  const save = migrate({ version: SAVE_VERSION, settings, progress }, levelCount);
  writeSave(store, save);
  return save;
}

/** Marker so an imported file is recognisably a Lumínis save. */
const EXPORT_APP = 'luminis';

/** Save as a self-describing JSON file the player can keep or move to another device. */
export function exportSave(save: SaveData, now = new Date()): string {
  return JSON.stringify({ app: EXPORT_APP, exportedAt: now.toISOString(), ...save }, null, 2);
}

/** `reason` selects the message shown to the player (translated by the UI). */
export class ImportError extends Error {
  constructor(readonly reason: 'notSave' | 'newer') {
    super(reason === 'notSave' ? 'not a Lumínis save' : 'save from a newer game version');
  }
}

/**
 * Read an exported save. Throws ImportError when the file is not a Lumínis save or comes
 * from a newer version of the game.
 */
export function importSave(text: string, levelCount: number): SaveData {
  const raw = parse(text);
  if (!isObj(raw) || raw.app !== EXPORT_APP) throw new ImportError('notSave');
  if (typeof raw.version !== 'number' || raw.version > SAVE_VERSION) throw new ImportError('newer');
  return migrate(raw, levelCount);
}

export function clearSave(store: KeyValueStore): void {
  for (const k of [SAVE_KEY, LEGACY_SETTINGS_KEY, LEGACY_PROGRESS_KEY])
    try {
      store.removeItem(k);
    } catch {
      /* storage unavailable: nothing to clear */
    }
}

export function writeSave(store: KeyValueStore, save: SaveData): void {
  try {
    store.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage full or blocked (private mode): the game keeps working without persistence.
  }
}

function safeGet(store: KeyValueStore, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

/** The browser's localStorage if usable, else an in-memory store. */
export function browserStore(): KeyValueStore {
  try {
    const probe = '__luminis_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    const m = new Map<string, string>();
    return {
      getItem: (k) => m.get(k) ?? null,
      setItem: (k, v) => void m.set(k, v),
      removeItem: (k) => void m.delete(k),
    };
  }
}
