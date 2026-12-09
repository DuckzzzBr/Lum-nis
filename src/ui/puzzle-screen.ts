import { evaluate, FILTER_MASK, PuzzleSession, type Evaluation, type LevelData } from '../core/index.ts';
import { vibrate, type Sfx } from '../audio/sfx.ts';
import { BEAM_COLORS, cellFromPoint, drawBoard } from '../render/puzzle-canvas.ts';
import type { Progress, Settings } from '../storage/save.ts';
import { byId } from './dom.ts';

const PIECE_NAME: Readonly<Record<string, string>> = {
  s: 'Divisor',
  m: 'Espelho',
  P: 'Prisma',
  R: 'Filtro R',
  G: 'Filtro G',
  B: 'Filtro B',
  Y: 'Filtro Y',
  C: 'Filtro C',
  M: 'Filtro M',
};

const ICON: Readonly<Record<string, string>> = {
  m: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" opacity=".45"/><path d="M6.5 17.5L17.5 6.5" stroke="#dfe8ff" stroke-width="3" stroke-linecap="round"/></svg>',
  s: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" opacity=".45"/><path d="M6.5 17.5L17.5 6.5" stroke="#9fe8ff" stroke-width="3" stroke-dasharray="3 3" stroke-linecap="round"/><path d="M4 12h16" stroke="#dfe8ff" stroke-width="1.6" opacity=".7"/></svg>',
  P: '<svg viewBox="0 0 24 24"><path d="M12 3.5L21 20H3Z" fill="rgba(160,200,255,.25)" stroke="#cfe4ff" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  del: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#ff8a8a" stroke-width="2.6" stroke-linecap="round"/></svg>',
};

function icon(k: string): string {
  const known = ICON[k];
  if (known) return known;
  const c = BEAM_COLORS[FILTER_MASK[k] ?? 7] ?? '#fff';
  return `<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" fill="${c}" fill-opacity=".4" stroke="${c}" stroke-width="2"/></svg>`;
}

interface Deps {
  levels: readonly LevelData[];
  settings: Settings;
  progress: Progress;
  sfx: Sfx;
  /** Called (after the victory toast) when a level is completed. */
  onComplete(index: number): void;
}

export function createPuzzleScreen({ levels, settings, progress, sfx, onComplete }: Deps) {
  const canvas = byId<HTMLCanvasElement>('c');
  const ctx = canvas.getContext('2d')!;
  const tray = byId('tools');
  const toast = byId('msg');

  let index = 0;
  let session!: PuzzleSession;
  let state!: Evaluation;
  let won = false;
  let timer = 0;
  let raf = 0;

  const say = (text: string) => {
    toast.textContent = text;
  };

  function buildTray() {
    const keys = Object.keys(session.inv);
    const button = (k: string, label: string, count?: number) =>
      `<button class="tool${session.tool === k ? ' sel' : ''}" data-k="${k}"${count !== undefined && count < 1 ? ' disabled' : ''}>` +
      `${icon(k)}<span class="tn">${label}</span>${count !== undefined ? `<b>${count}</b>` : ''}</button>`;
    let html = keys.map((k) => button(k, PIECE_NAME[k] ?? k, session.inv[k])).join('');
    if (keys.length) html += button('del', 'Remover');
    tray.innerHTML = html;
  }

  function recalc() {
    const level = levels[index]!;
    state = evaluate(session.grid, level.doors ?? {});
    byId('lvlnum').textContent = `Fase ${index + 1} de ${levels.length}`;
    byId('lvlname').textContent = level.name;
    byId('dots').innerHTML = levels
      .map((_, i) => `<i class="${i === index ? 'on' : i < index ? 'done' : ''}"></i>`)
      .join('');
    byId('mv').textContent = `Ações ${session.moves}`;
    if (!won && state.won) {
      won = true;
      sfx.win();
      vibrate(settings, [40, 60, 80]);
      say(index < levels.length - 1 ? 'Fase completa! ✨' : 'Todas as fases completas! ✨');
      const finished = index;
      timer = window.setTimeout(() => onComplete(finished), 1800);
    }
  }

  function draw(now = performance.now()) {
    const level = levels[index]!;
    drawBoard(
      ctx,
      {
        grid: session.grid,
        placed: session.placed,
        doors: level.doors ?? {},
        open: state.open,
        segments: state.segments,
        lit: state.lit,
        hitCrystals: state.hitCrystals,
      },
      settings,
      now,
    );
  }

  function frame(now: number) {
    draw(now);
    raf = requestAnimationFrame(frame);
  }

  function load(i: number) {
    window.clearTimeout(timer);
    index = i;
    won = false;
    session = new PuzzleSession(levels[i]!);
    byId('info').textContent = levels[i]!.info;
    say('');
    buildTray();
    recalc();
    draw();
  }

  tray.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-k]');
    if (!btn || btn.disabled) return;
    session.pick(btn.dataset.k!);
    buildTray();
  });

  canvas.addEventListener('click', (e) => {
    if (won) return;
    const cell = cellFromPoint(canvas, e.clientX, e.clientY);
    if (!cell) return;
    const move = session.click(cell.x, cell.y);
    if (!move) return;
    if (move.kind === 'place') {
      sfx.place();
      vibrate(settings, 15);
    } else if (move.kind === 'rotate') {
      sfx.tick();
      vibrate(settings, 8);
    } else sfx.remove();
    buildTray();
    recalc();
    draw();
  });

  byId('reset').addEventListener('click', () => load(index));
  byId('prev').addEventListener('click', () => load(Math.max(0, index - 1)));
  byId('next').addEventListener('click', () => {
    if (index + 1 <= progress.unlocked) load(index + 1);
    else say('Fase bloqueada: conclua esta primeiro.');
  });

  return {
    /** Show level i and start animating. */
    open(i: number) {
      load(i);
      if (!raf) raf = requestAnimationFrame(frame);
    },
    /** Stop animating (the screen is hidden). */
    close() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    get index() {
      return index;
    },
  };
}
