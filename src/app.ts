/** Wires the modules together and switches between the menu, map and puzzle screens. */
import { createPlaceholderMusic } from './audio/music.ts';
import { createSfx } from './audio/sfx.ts';
import { levels } from './data/index.ts';
import { browserStore, loadSave, SAVE_KEY, writeSave } from './storage/save.ts';
import { byId } from './ui/dom.ts';
import { createPuzzleScreen } from './ui/puzzle-screen.ts';
import { initProgressPanel } from './ui/progress-panel.ts';
import { initSettingsPanel } from './ui/settings-panel.ts';
import { createWorld, type WorldApi } from './world/world.js';

export function startApp(): void {
  const store = browserStore();
  const firstRun = store.getItem(SAVE_KEY) === null;
  const save = loadSave(store, levels.length);
  const { settings, progress } = save;
  const persist = () => writeSave(store, save);
  // Respect the system's reduced-motion preference until the player chooses otherwise.
  if (firstRun && matchMedia('(prefers-reduced-motion: reduce)').matches) settings.calm = true;

  const music = createPlaceholderMusic();
  const sfx = createSfx(settings);
  const panel = initSettingsPanel({ settings, save: persist, music, sfx });
  initProgressPanel({ store, save, levelCount: levels.length });

  const screens = { menu: byId('menu'), map: byId('map'), game: byId('game') };
  const gear = byId('gear');

  const puzzle = createPuzzleScreen({
    levels,
    settings,
    progress,
    sfx,
    onComplete(i, stars) {
      progress.done[i] = true;
      progress.stars[i] = Math.max(progress.stars[i] ?? 0, stars);
      if (i + 1 < levels.length && progress.unlocked < i + 1) progress.unlocked = i + 1;
      progress.cur = i;
      persist();
      showMap({ from: i, walk: i + 1 < levels.length ? i + 1 : null, celebrate: true });
    },
  });

  const world: WorldApi = createWorld({
    levels,
    progress,
    saveProgress: persist,
    sfx,
    settings,
    settingsOpen: panel.isOpen,
    onEnter: (i: number) => enterLevel(i),
  });

  function showOnly(name: keyof typeof screens) {
    for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
    gear.hidden = name === 'menu';
  }

  // Dev-only handle for measuring the renderer from the console (stripped from production builds).
  if (import.meta.env.DEV) (window as unknown as { __luminis: unknown }).__luminis = { world };

  function showMap(o: Parameters<WorldApi['show']>[0] = {}) {
    puzzle.close();
    showOnly('map');
    world.show(o);
  }

  function enterLevel(i: number) {
    world.hide();
    showOnly('game');
    puzzle.open(i);
  }

  byId('play').addEventListener('click', () => {
    if (settings.music) music.start();
    showMap();
  });
  byId('mapHome').addEventListener('click', () => {
    world.hide();
    showOnly('menu');
  });
  byId('home').addEventListener('click', () => showMap({ from: Math.min(puzzle.index, progress.unlocked) }));
}
