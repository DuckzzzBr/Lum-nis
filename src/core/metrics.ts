/** Level quality metrics used to build and check the campaign's difficulty curve. */
import { EMPTY, FILTER_MASK, TARGET_MASK, isRotatable, placedCharOf, rotated } from './constants.ts';
import { evaluate } from './evaluate.ts';
import { mulberry32 } from './generator.ts';
import type { LevelData } from './level.ts';
import { parOf } from './scoring.ts';
import { solveLevel } from './solver.ts';

/** Share of random boards (random rotations + random placements) that win. Lower = less guessable. */
export function guessability(
  level: Pick<LevelData, 'grid' | 'inv' | 'doors'>,
  trials: number,
  seed = 7,
): number {
  const R = mulberry32(seed);
  const base = level.grid.map((r) => r.split(''));
  const empty: [number, number][] = [];
  base.forEach((row, y) => row.forEach((ch, x) => ch === EMPTY && empty.push([x, y])));
  const items = Object.entries(level.inv ?? {}).flatMap(([k, n]) => Array<string>(n ?? 0).fill(k));
  let wins = 0;
  for (let t = 0; t < trials; t++) {
    const g = base.map((r) => r.slice());
    g.forEach((row, y) => row.forEach((ch, x) => isRotatable(ch) && R() < 0.5 && (g[y]![x] = rotated(ch))));
    const free = empty.slice();
    for (const k of items) {
      const [x, y] = free.splice(Math.floor(R() * free.length), 1)[0]!;
      const ch = placedCharOf(k);
      g[y]![x] = R() < 0.5 ? rotated(ch) : ch;
    }
    if (evaluate(g, level.doors ?? {}).won) wins++;
  }
  return wins / trials;
}

export interface LevelMetrics {
  /** Moves for three stars. */
  par: number;
  /** Inventory pieces + rotatable pre-placed pieces. */
  pieces: number;
  /** Winning boards found (capped at 3) and whether the search was complete. */
  solutions: number;
  proven: boolean;
  /** Random-win rate per 1000 boards. */
  guessPerMille: number;
  mechanics: string[];
}

export function mechanicsOf(level: Pick<LevelData, 'grid' | 'inv' | 'doors'>): string[] {
  const flat = level.grid.join('') + Object.keys(level.inv ?? {}).join('');
  const m = new Set<string>();
  if (/[/xm]/.test(flat)) m.add('mirror');
  if (/[qzs]/.test(flat)) m.add('splitter');
  if (flat.includes('P')) m.add('prism');
  if ([...flat].some((c) => c in FILTER_MASK)) m.add('filter');
  const grid = level.grid.join('');
  if ([...grid].some((c) => [3, 5, 6].includes(TARGET_MASK[c] ?? 0))) m.add('mix');
  if (Object.keys(level.doors ?? {}).length) m.add('door');
  if (flat.includes('k')) m.add('crystal');
  if ((flat.match(/[>v<^]/g) ?? []).length > 1) m.add('multi-source');
  return [...m];
}

export function measure(level: LevelData, opts: { nodes?: number; trials?: number } = {}): LevelMetrics {
  const rot = level.grid.join('').split('').filter(isRotatable).length;
  const inv = Object.values(level.inv ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  const s = solveLevel(level, { maxSolutions: 3, maxNodes: opts.nodes ?? 40_000 });
  return {
    par: parOf(level),
    pieces: rot + inv,
    solutions: s.solutions.length,
    proven: !s.exhausted,
    guessPerMille: Math.round(guessability(level, opts.trials ?? 2000) * 1000),
    mechanics: mechanicsOf(level),
  };
}
