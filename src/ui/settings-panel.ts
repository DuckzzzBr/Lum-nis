import { DEFAULT_SETTINGS, type Settings } from '../storage/save.ts';
import type { MusicPlayer } from '../audio/music.ts';
import { vibrate, type Sfx } from '../audio/sfx.ts';
import { byId } from './dom.ts';

const TOGGLES = ['music', 'sfx', 'calm', 'cb', 'vib'] as const;
const RANGES = ['musicVol', 'sfxVol', 'bright', 'glow'] as const;

interface Deps {
  /** Live settings object; mutated in place so every module sees changes. */
  settings: Settings;
  save(): void;
  music: MusicPlayer;
  sfx: Sfx;
}

/** Apply settings that affect the page as a whole. */
export function applySettings(s: Settings, music: MusicPlayer): void {
  document.documentElement.style.filter = s.bright === 100 ? '' : `brightness(${s.bright / 100})`;
  document.body.classList.toggle('calm', s.calm);
  music.setVolume(s.musicVol / 100);
}

export function initSettingsPanel({ settings, save, music, sfx }: Deps) {
  const modal = byId('settings');
  const input = (k: string) => byId<HTMLInputElement>(`s-${k}`);

  const lang = byId<HTMLSelectElement>('s-lang');
  const sync = () => {
    lang.value = settings.lang;
    for (const k of TOGGLES) input(k).checked = settings[k];
    for (const k of RANGES) input(k).value = String(settings[k]);
  };
  const toggleMusic = () => (settings.music ? music.start() : music.stop());
  const changed = () => {
    save();
    applySettings(settings, music);
  };

  for (const k of TOGGLES)
    input(k).addEventListener('change', (e) => {
      settings[k] = (e.target as HTMLInputElement).checked;
      changed();
      if (k === 'music') toggleMusic();
      if (k === 'vib' && settings.vib) vibrate(settings, 30);
      if (k === 'sfx' && settings.sfx) sfx.place();
    });
  for (const k of RANGES)
    input(k).addEventListener('input', (e) => {
      settings[k] = Number((e.target as HTMLInputElement).value);
      changed();
    });
  input('sfxVol').addEventListener('change', () => sfx.place());
  // Changing language reloads the page so every screen (including the map) is rebuilt in it.
  lang.addEventListener('change', () => {
    settings.lang = lang.value as Settings['lang'];
    save();
    location.reload();
  });
  if (typeof navigator.vibrate !== 'function') byId('row-vib').hidden = true;

  const open = () => {
    sync();
    modal.hidden = false;
    byId('s-close').focus();
  };
  const close = () => {
    modal.hidden = true;
  };
  byId('gear').addEventListener('click', open);
  byId('menuSettings').addEventListener('click', open);
  byId('s-close').addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) close();
  });
  byId('s-reset').addEventListener('click', () => {
    const before = settings.lang;
    Object.assign(settings, DEFAULT_SETTINGS);
    if (settings.lang !== before) {
      save();
      location.reload();
      return;
    }
    changed();
    sync();
    toggleMusic();
  });

  applySettings(settings, music);
  return { isOpen: () => !modal.hidden };
}
