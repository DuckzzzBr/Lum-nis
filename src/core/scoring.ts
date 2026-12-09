import { EMPTY } from './constants.ts';
import type { LevelData, SolutionStep } from './level.ts';

/**
 * Move target for three stars: the clicks the known solution needs. Placing "/" or "q"
 * is one click; "x" or "z" is a placement plus a rotation; rotating a fixed piece is one.
 * A level file may override it with `par`.
 */
export function parOf(level: Pick<LevelData, 'grid' | 'solution' | 'par'>): number {
  if (level.par) return level.par;
  let clicks = 0;
  for (const [x, y, ch] of level.solution) {
    const before = level.grid[y]![x]!;
    if (before === ch) continue;
    clicks += before === EMPTY && (ch === 'x' || ch === 'z') ? 2 : 1;
  }
  return Math.max(1, clicks);
}

export type Stars = 1 | 2 | 3;

/**
 * 3 stars at or under par, 2 stars within 50% (+1) of par, else 1.
 * Revealing the solution hint (hint level 2) caps the result at 2 stars.
 */
export function starsFor(moves: number, par: number, revealedHint: boolean): Stars {
  const raw: Stars = moves <= par ? 3 : moves <= Math.ceil(par * 1.5) + 1 ? 2 : 1;
  return revealedHint && raw === 3 ? 2 : raw;
}

/** The first step of the known solution the board does not match yet, or null if all match. */
export function nextHintStep(
  level: Pick<LevelData, 'solution'>,
  grid: readonly (readonly string[])[],
): SolutionStep | null {
  for (const step of level.solution) {
    const [x, y, ch] = step;
    if (grid[y]?.[x] !== ch) return step;
  }
  return null;
}
