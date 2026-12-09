/**
 * Level generator: a TypeScript port of the prototype's tools/gen.cjs `makeLevel`, built on
 * the shared engine. With `maxBeams: 150` it reproduces gen.cjs exactly (same seed, same
 * level); the default uses the game's own beam budget so generated levels always behave
 * the same in play.
 *
 * Idea: place sources and walls, drop pieces where light already passes, put targets where
 * beams end or cross, add doors and crystals, then scramble the pre-placed pieces and hide
 * the inventory ones. A level is kept only if every solution piece is necessary.
 */
import { COLS, DX, DY, EMPTY, ROWS, SOURCE_DIR } from './constants.ts';
import { evaluate, targetsOf } from './evaluate.ts';
import type { LevelData, SolutionStep } from './level.ts';
import { traceBeams, type TraceOptions } from './trace.ts';

export interface GenSpec {
  /** Light sources. */
  src: number;
  walls?: number;
  /** Doors (0-2). */
  doors?: number;
  /** Pre-placed (p) and inventory (i) mirrors (m), splitters (s) and prisms (p). */
  pm?: number;
  im?: number;
  ps?: number;
  is?: number;
  fp?: number;
  ip?: number;
  /** Pre-placed random filters, and filters given in the inventory. */
  fpre?: number;
  fInv?: string[];
  crystals?: number;
  targets: number;
  /** Allow targets where two beams cross (colour mixing). */
  mix?: number;
  /** Extra inventory pieces that are not needed. */
  decoy?: string[];
}

export interface Generated {
  grid: string[];
  inv: Record<string, number>;
  doors: Record<string, string>;
  solution: SolutionStep[];
  spec: GenSpec;
  seed: number;
}

const COLOR_CHAR: Readonly<Record<number, string>> = {
  1: 'r',
  2: 'g',
  4: 'b',
  3: 'y',
  6: 'c',
  5: 'm',
  7: 'w',
};
const flipped = (ch: string) => ({ '/': 'x', x: '/', q: 'z', z: 'q' })[ch] ?? ch;

/** Same PRNG as the prototype (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Piece {
  type: string;
  inv: boolean;
}

/** One attempt with one seed. Returns null when the attempt is rejected. */
export function makeLevel(spec: GenSpec, seed: number, opts: TraceOptions = {}): Generated | null {
  const R = mulberry32(seed);
  const rint = (n: number) => Math.floor(R() * n);
  const pick = <T>(a: readonly T[]): T => a[rint(a.length)]!;
  const shuffle = <T>(a: T[]): T[] => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = rint(i + 1);
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  };
  const g: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill(EMPTY));
  const doors: Record<string, string> = {};
  const trace = (grid: string[][], open: Record<string, boolean> = {}) => traceBeams(grid, doors, open, opts);
  const solve = (grid: string[][]) => evaluate(grid, doors, opts);

  // Sources on the border, no two sharing a row or column.
  const cand: [number, number, string][] = [];
  for (let y = 1; y < ROWS - 1; y++) {
    cand.push([0, y, '>']);
    cand.push([COLS - 1, y, '<']);
  }
  for (let x = 1; x < COLS - 1; x++) {
    cand.push([x, 0, 'v']);
    cand.push([x, ROWS - 1, '^']);
  }
  shuffle(cand);
  const srcs: [number, number, string][] = [];
  for (const [x, y, c] of cand) {
    if (srcs.length >= spec.src) break;
    if (srcs.some((s) => s[0] === x || s[1] === y)) continue;
    srcs.push([x, y, c]);
    g[y]![x] = c;
  }
  if (srcs.length < spec.src) return null;

  // Walls, never in the first two cells in front of a source.
  const front = new Set<string>();
  for (const [x, y, c] of srcs) {
    const d = SOURCE_DIR[c]!;
    for (let k = 1; k <= 2; k++) front.add(`${x + DX[d]! * k},${y + DY[d]! * k}`);
  }
  for (let i = 0; i < (spec.walls ?? 0); i++)
    for (let t = 0; t < 30; t++) {
      const x = rint(COLS);
      const y = rint(ROWS);
      if (g[y]![x] === EMPTY && !front.has(`${x},${y}`)) {
        g[y]![x] = '#';
        break;
      }
    }

  const pieces: Piece[] = [];
  const add = (n: number | undefined, type: string, inv: boolean) => {
    for (let i = 0; i < (n ?? 0); i++) pieces.push({ type, inv });
  };
  add(spec.pm, 'm', false);
  add(spec.im, 'm', true);
  add(spec.ps, 's', false);
  add(spec.is, 's', true);
  add(spec.fp, 'P', false);
  add(spec.ip, 'P', true);
  for (let i = 0; i < (spec.fpre ?? 0); i++)
    pieces.push({ type: pick(['R', 'G', 'B', 'Y', 'C', 'M']), inv: false });
  for (const f of spec.fInv ?? []) pieces.push({ type: f, inv: true });
  shuffle(pieces);
  const branching = (p: Piece) => (p.type === 'P' || p.type === 's' ? 0 : 1);
  pieces.sort((a, b) => branching(a) - branching(b));

  // Drop each piece on a random empty cell that light currently crosses.
  const sol: { x: number; y: number; ch: string; type: string; inv: boolean }[] = [];
  for (const p of pieces) {
    const cells = trace(g).cells.filter((c) => g[c.y]![c.x] === EMPTY);
    const uniq = [...new Map(cells.map((c) => [`${c.x},${c.y}`, c])).values()];
    if (!uniq.length) return null;
    const c = pick(uniq);
    const ch = p.type === 'm' ? pick(['/', 'x']) : p.type === 's' ? pick(['q', 'z']) : p.type;
    g[c.y]![c.x] = ch;
    sol.push({ x: c.x, y: c.y, ch, type: p.type, inv: p.inv });
  }

  // Targets where beams end, or (with mix) where two beams cross.
  for (let t = 0; t < spec.targets; t++) {
    const r = trace(g);
    const len: Record<number, number> = {};
    for (const c of r.cells) len[c.beam] = (len[c.beam] ?? 0) + 1;
    const cands: { x: number; y: number; mask: number; w: number }[] = [];
    for (const e of r.ends)
      if (g[e.y]![e.x] === EMPTY)
        cands.push({ x: e.x, y: e.y, mask: e.color, w: 3 * (1 + (len[e.beam] ?? 0) / 6) });
    if (spec.mix) {
      const by: Record<string, { x: number; y: number; ids: Set<number>; mask: number }> = {};
      for (const c of r.cells) {
        if (g[c.y]![c.x] !== EMPTY) continue;
        const k = `${c.x},${c.y}`;
        const b = (by[k] ??= { x: c.x, y: c.y, ids: new Set(), mask: 0 });
        b.ids.add(c.beam);
        b.mask |= c.color;
      }
      for (const k in by)
        if (by[k]!.ids.size >= 2) cands.push({ x: by[k]!.x, y: by[k]!.y, mask: by[k]!.mask, w: 5 });
    }
    const uq = [...new Map(cands.map((c) => [`${c.x},${c.y}`, c])).values()];
    if (!uq.length) return null;
    let rr = R() * uq.reduce((a, c) => a + c.w, 0);
    let sel = uq[0]!;
    for (const c of uq) {
      rr -= c.w;
      if (rr <= 0) {
        sel = c;
        break;
      }
    }
    g[sel.y]![sel.x] = COLOR_CHAR[sel.mask]!;
  }
  if (!solve(g).won) return null;

  // Doors: block the light feeding one target, opened by another target's colour.
  for (let d = 0; d < (spec.doors ?? 0); d++) {
    const dc = 'DE'[d]!;
    let ok = false;
    for (let t = 0; t < 40 && !ok; t++) {
      const T = targetsOf(g);
      if (T.length < 2) return null;
      const t2 = pick(T);
      const t1 = pick(T);
      if (t1.ch === t2.ch) continue;
      const r = trace(g, { D: true, E: true });
      const ids = new Set(r.cells.filter((c) => c.x === t2.x && c.y === t2.y).map((c) => c.beam));
      const cs = r.cells.filter((c) => ids.has(c.beam) && g[c.y]![c.x] === EMPTY);
      if (!cs.length) continue;
      const c = pick(cs);
      g[c.y]![c.x] = dc;
      doors[dc] = t1.ch;
      if (solve(g).won) ok = true;
      else {
        g[c.y]![c.x] = EMPTY;
        delete doors[dc];
      }
    }
    if (!ok) return null;
  }

  // Scramble: hide inventory pieces, rotate most pre-placed ones.
  const S = g.map((r) => r.slice());
  const init = g.map((r) => r.slice());
  for (const p of sol) {
    if (p.inv) init[p.y]![p.x] = EMPTY;
    else if ((p.type === 'm' || p.type === 's') && R() < 0.75) init[p.y]![p.x] = flipped(p.ch);
  }

  // Crystals next to (not on) the solution's light paths.
  const solCells = new Set(trace(S, solve(S).open).cells.map((c) => `${c.x},${c.y}`));
  const ini = solve(init);
  const cc = shuffle([
    ...new Map(
      trace(init, ini.open)
        .cells.filter((c) => init[c.y]![c.x] === EMPTY && !solCells.has(`${c.x},${c.y}`))
        .map((c) => [`${c.x},${c.y}`, c]),
    ).values(),
  ]);
  const adj: { x: number; y: number }[] = [];
  for (const k of solCells) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d]!;
      const ny = y + DY[d]!;
      if (
        nx >= 0 &&
        ny >= 0 &&
        nx < COLS &&
        ny < ROWS &&
        init[ny]![nx] === EMPTY &&
        !solCells.has(`${nx},${ny}`)
      )
        adj.push({ x: nx, y: ny });
    }
  }
  shuffle(adj);
  let placedK = 0;
  for (const c of [...cc, ...adj]) {
    if (placedK >= (spec.crystals ?? 0)) break;
    if (init[c.y]![c.x] !== EMPTY || S[c.y]![c.x] !== EMPTY) continue;
    init[c.y]![c.x] = 'k';
    S[c.y]![c.x] = 'k';
    placedK++;
  }
  if (placedK < (spec.crystals ?? 0)) return null;
  if (!solve(S).won || solve(init).won) return null;

  // Every solution piece must matter.
  for (const p of sol) {
    const v = S.map((r) => r.slice());
    v[p.y]![p.x] = p.type === 'm' || p.type === 's' ? flipped(p.ch) : EMPTY;
    if (solve(v).won) return null;
  }

  const inv: Record<string, number> = {};
  for (const p of sol) if (p.inv) inv[p.type] = (inv[p.type] ?? 0) + 1;
  for (const d of spec.decoy ?? []) inv[d] = (inv[d] ?? 0) + 1;
  return {
    grid: init.map((r) => r.join('')),
    inv,
    doors,
    solution: sol.map((p) => [p.x, p.y, p.ch] as const),
    spec,
    seed,
  };
}

/** Try consecutive seeds from `seed` until a level is accepted. */
export function generate(
  spec: GenSpec,
  seed: number,
  opts: TraceOptions & { maxAttempts?: number } = {},
): Generated | null {
  const max = opts.maxAttempts ?? 20_000;
  for (let n = 1; n <= max; n++) {
    const L = makeLevel(spec, seed + n, opts);
    if (L) return L;
  }
  return null;
}

/** Wrap a generated level as a level file. */
export function toLevelData(g: Generated, id: string, name: string, info: string): LevelData {
  return {
    id,
    name,
    info,
    grid: g.grid,
    ...(Object.keys(g.inv).length ? { inv: g.inv } : {}),
    ...(Object.keys(g.doors).length ? { doors: g.doors } : {}),
    solution: g.solution,
    origin: { tool: 'generator', seed: g.seed, spec: g.spec as unknown as Record<string, unknown> },
  };
}
