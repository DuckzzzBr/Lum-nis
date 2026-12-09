import {
  EMPTY,
  evaluate,
  FILTER_MASK,
  nextHintStep,
  parOf,
  placedCharOf,
  PuzzleSession,
  starsFor,
  targetsOf,
  TARGET_MASK,
  type Evaluation,
  type LevelData,
  type Stars,
} from '../core/index.ts';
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

const COLOR_NAME: Readonly<Record<number, string>> = {
  1: 'vermelho',
  2: 'verde',
  4: 'azul',
  3: 'amarelo',
  6: 'ciano',
  5: 'magenta',
  7: 'branco',
};

const ICON: Readonly<Record<string, string>> = {
  m: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" opacity=".45"/><path d="M6.5 17.5L17.5 6.5" stroke="#dfe8ff" stroke-width="3" stroke-linecap="round"/></svg>',
  s: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" opacity=".45"/><path d="M6.5 17.5L17.5 6.5" stroke="#9fe8ff" stroke-width="3" stroke-dasharray="3 3" stroke-linecap="round"/><path d="M4 12h16" stroke="#dfe8ff" stroke-width="1.6" opacity=".7"/></svg>',
  P: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5L21 20H3Z" fill="rgba(160,200,255,.25)" stroke="#cfe4ff" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#ff8a8a" stroke-width="2.6" stroke-linecap="round"/></svg>',
};

function icon(k: string): string {
  const known = ICON[k];
  if (known) return known;
  const c = BEAM_COLORS[FILTER_MASK[k] ?? 7] ?? '#fff';
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="${c}" fill-opacity=".4" stroke="${c}" stroke-width="2"/></svg>`;
}

const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

interface Deps {
  levels: readonly LevelData[];
  settings: Settings;
  progress: Progress;
  sfx: Sfx;
  /** Called (after the victory toast) when a level is completed. */
  onComplete(index: number, stars: Stars): void;
}

export function createPuzzleScreen({ levels, settings, progress, sfx, onComplete }: Deps) {
  const canvas = byId<HTMLCanvasElement>('c');
  const ctx = canvas.getContext('2d')!;
  const tray = byId('tools');
  const toast = byId('msg');
  const hintText = byId('hintText');
  const undoBtn = byId<HTMLButtonElement>('undo');
  const redoBtn = byId<HTMLButtonElement>('redo');
  const hintBtn = byId<HTMLButtonElement>('hint');

  let index = 0;
  let session!: PuzzleSession;
  let state!: Evaluation;
  let won = false;
  let timer = 0;
  let raf = 0;
  /** 0 = no hint yet, 1 = text hint shown, 2 = next piece shown on the board. */
  let hintLevel = 0;
  let usedSolutionHint = false;
  let hover: { x: number; y: number } | null = null;
  /** Keyboard cursor; shown only while the board has keyboard focus. */
  let cursor: { x: number; y: number } | null = null;
  let preview: Evaluation | null = null;
  let previewKey = '';

  const level = () => levels[index]!;
  const say = (text: string) => {
    toast.textContent = text;
  };

  function buildTray() {
    const keys = Object.keys(session.inv);
    const button = (k: string, label: string, count?: number) =>
      `<button class="tool${session.tool === k ? ' sel' : ''}" data-k="${k}" aria-pressed="${session.tool === k}"` +
      ` aria-label="${label}${count !== undefined ? `, ${count} restante${count === 1 ? '' : 's'}` : ''}"` +
      `${count !== undefined && count < 1 ? ' disabled' : ''}>` +
      `${icon(k)}<span class="tn">${label}</span>${count !== undefined ? `<b>${count}</b>` : ''}</button>`;
    let html = keys.map((k) => button(k, PIECE_NAME[k] ?? k, session.inv[k])).join('');
    if (keys.length) html += button('del', 'Remover');
    tray.innerHTML = html;
  }

  function updateButtons() {
    undoBtn.disabled = won || !session.canUndo;
    redoBtn.disabled = won || !session.canRedo;
    hintBtn.disabled = won;
  }

  function recalc() {
    const lv = level();
    state = evaluate(session.grid, lv.doors ?? {});
    preview = null;
    byId('lvlnum').textContent = `Fase ${index + 1} de ${levels.length}`;
    byId('lvlname').textContent = lv.name;
    byId('dots').innerHTML = levels
      .map((_, i) => `<i class="${i === index ? 'on' : i < index ? 'done' : ''}"></i>`)
      .join('');
    const par = parOf(lv);
    const best = progress.stars[index] ?? 0;
    byId('mv').textContent = `Ações ${session.moves} · meta ${par}${best ? ` · ${starText(best)}` : ''}`;
    updateButtons();
    if (!won && state.won) {
      won = true;
      hover = null;
      updateButtons();
      sfx.win();
      vibrate(settings, [40, 60, 80]);
      const stars = starsFor(session.moves, par, usedSolutionHint);
      say(
        `${index < levels.length - 1 ? 'Fase completa!' : 'Todas as fases completas!'} ${starText(stars)}` +
          (stars < 3 ? (usedSolutionHint ? ' (com dica)' : ` · meta: ${par} ações`) : ''),
      );
      const finished = index;
      timer = window.setTimeout(() => onComplete(finished, stars), 2200);
    }
  }

  /** The piece the hover would place, if a tool is selected and the cell is free. */
  function ghost() {
    if (!hover || won || !session.tool || session.tool === 'del') return null;
    if (session.grid[hover.y]?.[hover.x] !== EMPTY || (session.inv[session.tool] ?? 0) < 1) return null;
    return { ...hover, ch: placedCharOf(session.tool) };
  }

  /** Board evaluation with the ghost piece placed; cached until the ghost or the board changes. */
  function previewFor(g: { x: number; y: number; ch: string } | null) {
    if (!g) return null;
    const key = `${g.x},${g.y},${g.ch}`;
    if (preview && previewKey === key) return preview;
    const grid = session.grid.map((r) => r.slice());
    grid[g.y]![g.x] = g.ch;
    preview = evaluate(grid, level().doors ?? {});
    previewKey = key;
    return preview;
  }

  function draw(now = performance.now()) {
    const lv = level();
    const g = ghost();
    const pv = previewFor(g);
    const step = hintLevel >= 2 && !won ? nextHintStep(lv, session.grid) : null;
    drawBoard(
      ctx,
      {
        grid: session.grid,
        placed: session.placed,
        doors: lv.doors ?? {},
        open: state.open,
        segments: state.segments,
        lit: state.lit,
        hitCrystals: state.hitCrystals,
        ghost: g,
        previewSegments: pv?.segments ?? null,
        hint: step ? { x: step[0], y: step[1], ch: step[2] } : null,
        cursor,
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
    hintLevel = 0;
    usedSolutionHint = false;
    hover = null;
    session = new PuzzleSession(levels[i]!);
    byId('info').textContent = levels[i]!.info;
    hintText.hidden = true;
    hintText.textContent = '';
    say('');
    buildTray();
    recalc();
    draw();
  }

  function afterMove(kind: 'place' | 'rotate' | 'remove') {
    if (kind === 'place') {
      sfx.place();
      vibrate(settings, 15);
    } else if (kind === 'rotate') {
      sfx.tick();
      vibrate(settings, 8);
    } else sfx.remove();
    buildTray();
    recalc();
    draw();
  }

  /** Screen-reader description of a cell under the keyboard cursor. */
  function describeCell(x: number, y: number): string {
    const ch = session.grid[y]![x]!;
    const name: Record<string, string> = {
      '.': 'vazia',
      '#': 'parede',
      '/': 'espelho /',
      x: 'espelho \\',
      q: 'divisor /',
      z: 'divisor \\',
      P: 'prisma',
      k: 'cristal',
      D: 'porta',
      E: 'porta',
      '>': 'fonte',
      '<': 'fonte',
      '^': 'fonte',
      v: 'fonte',
    };
    const mask = TARGET_MASK[ch];
    const what = mask
      ? `alvo ${COLOR_NAME[mask]}${state.lit.has(`${x},${y}`) ? ', aceso' : ''}`
      : (name[ch] ?? PIECE_NAME[ch] ?? ch);
    return `Coluna ${x + 1}, linha ${y + 1}: ${what}.`;
  }

  /** First hint: which target is still missing light, from the level's own text if it has one. */
  function textHint(): string {
    const lv = level();
    if (lv.hints) return lv.hints[0];
    for (const t of targetsOf(session.grid)) {
      const got = state.trace.arrivals.get(`${t.x},${t.y}`) ?? 0;
      const want = TARGET_MASK[t.ch]!;
      if (got !== want) {
        const where = `coluna ${t.x + 1}, linha ${t.y + 1}`;
        if (!got)
          return `O alvo ${COLOR_NAME[want]} (${where}) ainda não recebe luz. De onde ela poderia vir?`;
        return `O alvo ${COLOR_NAME[want]} (${where}) recebe ${COLOR_NAME[got] ?? 'outra cor'}. Ele precisa de ${COLOR_NAME[want]} exato.`;
      }
    }
    if (state.hitCrystals.size) return 'Um cristal está sendo tocado pela luz: desvie o feixe dele.';
    return 'Todos os alvos estão quase lá: confira as portas e as cores.';
  }

  function showHint() {
    if (won) return;
    if (hintLevel === 0) {
      hintLevel = 1;
      hintText.textContent = `Dica: ${textHint()}`;
    } else {
      hintLevel = 2;
      usedSolutionHint = true;
      const lv = level();
      hintText.textContent = lv.hints
        ? `Dica: ${lv.hints[1]} (a casa destacada mostra a próxima peça)`
        : 'Dica: a casa destacada mostra a próxima peça da solução. (Máximo de 2 estrelas.)';
    }
    hintText.hidden = false;
    draw();
  }

  function undo() {
    if (won) return;
    const m = session.undo();
    if (m) afterMove(m.kind === 'place' ? 'remove' : m.kind === 'remove' ? 'place' : 'rotate');
  }
  function redo() {
    if (won) return;
    const m = session.redo();
    if (m) afterMove(m.kind);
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
    if (move) afterMove(move.kind);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return; // touch has no hover: tapping places at once
    const cell = cellFromPoint(canvas, e.clientX, e.clientY);
    hover = cell ? { x: cell.x, y: cell.y } : null;
  });
  canvas.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) {
      e.preventDefault();
      const c = cursor ?? { x: 0, y: 0 };
      cursor = {
        x: Math.max(0, Math.min(session.grid[0]!.length - 1, c.x + d[0]!)),
        y: Math.max(0, Math.min(session.grid.length - 1, c.y + d[1]!)),
      };
      hover = cursor;
      canvas.setAttribute('aria-label', describeCell(cursor.x, cursor.y));
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor && !won) {
      e.preventDefault();
      const move = session.click(cursor.x, cursor.y);
      if (move) afterMove(move.kind);
      canvas.setAttribute('aria-label', describeCell(cursor.x, cursor.y));
    }
  });
  canvas.addEventListener('focus', () => {
    cursor ??= { x: 0, y: 0 };
    hover = cursor;
  });
  canvas.addEventListener('blur', () => {
    cursor = null;
    hover = null;
  });
  canvas.addEventListener('pointerleave', () => {
    hover = null;
  });

  undoBtn.addEventListener('click', undo);
  redoBtn.addEventListener('click', redo);
  hintBtn.addEventListener('click', showHint);
  byId('reset').addEventListener('click', () => load(index));
  byId('prev').addEventListener('click', () => load(Math.max(0, index - 1)));
  byId('next').addEventListener('click', () => {
    if (index + 1 <= progress.unlocked) load(index + 1);
    else say('Fase bloqueada: conclua esta primeiro.');
  });

  window.addEventListener('keydown', (e) => {
    if (!raf || byId('settings').classList.contains('open')) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
    } else if ((e.ctrlKey || e.metaKey) && (k === 'y' || (k === 'z' && e.shiftKey))) {
      e.preventDefault();
      redo();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (k === 'h') showHint();
      else if (k === 'r') load(index);
      else if (k === 'escape' && session.tool) {
        session.pick(session.tool);
        buildTray();
      } else if (/^[1-9]$/.test(k)) {
        const btn = tray.querySelectorAll<HTMLButtonElement>('button[data-k]')[Number(k) - 1];
        btn?.click();
      }
    }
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
