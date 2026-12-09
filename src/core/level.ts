import type { DoorMap } from './trace.ts';

/** Inventory key -> count. Keys: m (mirror), s (splitter), P (prism), R G B Y C M (filters). */
export type Inventory = Readonly<Record<string, number>>;

export interface Level {
  name: string;
  info: string;
  grid: readonly string[];
  inv?: Inventory;
  doors?: DoorMap;
}

/** One move of a known solution: put `ch` at (x, y). Covers placing and rotating. */
export type SolutionStep = readonly [x: number, y: number, ch: string];

/** A level as stored in src/data/levels/<id>.json (validated by src/data/schema.ts). */
export interface LevelData extends Level {
  id: string;
  world?: string;
  solution: readonly SolutionStep[];
  hints?: readonly [string, string];
  par?: number;
  origin?: { tool: string; seed: number; spec: Record<string, unknown> };
}

export const toCells = (grid: readonly string[]): string[][] => grid.map((r) => r.split(''));

export function applySolution(grid: readonly string[], steps: readonly SolutionStep[]): string[][] {
  const g = toCells(grid);
  for (const [x, y, ch] of steps) {
    const row = g[y];
    if (!row || row[x] === undefined) throw new Error(`solution step outside the board: ${x},${y}`);
    row[x] = ch;
  }
  return g;
}
