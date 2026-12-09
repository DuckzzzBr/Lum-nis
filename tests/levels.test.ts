import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import {
  applySolution,
  evaluate,
  inventoryKeyOf,
  isRotatable,
  toCells,
  type Level,
  type SolutionStep,
} from '../src/core/index.ts';
import levelsJson from '../src/data/levels.json';
import solutionsJson from '../src/data/solutions.json';

const levels = levelsJson as unknown as Level[];
const solutions = solutionsJson as unknown as Record<string, SolutionStep[]>;
// The original generator, kept as an independent reference implementation.
const gen = createRequire(import.meta.url)('../tools/gen.cjs') as {
  solve: (g: string[][], doors: Record<string, string>) => { win: boolean };
};

describe('level data', () => {
  it('has 30 levels and a solution for each', () => {
    expect(levels).toHaveLength(30);
    for (let n = 1; n <= 30; n++) expect(solutions[n], `level ${n}`).toBeDefined();
  });
});

describe.each(levels.map((level, i) => ({ n: i + 1, level })))('level $n: $level.name', ({ n, level }) => {
  const doors = level.doors ?? {};
  const steps = solutions[n]!;

  it('is a 10x7 board', () => {
    expect(level.grid).toHaveLength(7);
    for (const row of level.grid) expect(row).toHaveLength(10);
  });

  it('does not start solved', () => {
    expect(evaluate(level.grid, doors).won).toBe(false);
  });

  it('is completed by its known solution', () => {
    const e = evaluate(applySolution(level.grid, steps), doors);
    expect(e.won).toBe(true);
    expect(e.trace.truncated).toBe(false);
    expect(e.oscillating).toBe(false);
  });

  it('solution only uses legal moves and the given inventory', () => {
    const start = toCells(level.grid);
    const left: Record<string, number> = { ...(level.inv ?? {}) };
    for (const [x, y, ch] of steps) {
      const before = start[y]![x]!;
      // Generated solutions also list pre-placed pieces already in their final state.
      if (before === ch) continue;
      if (before === '.') {
        const k = inventoryKeyOf(ch);
        left[k] = (left[k] ?? 0) - 1;
        expect(left[k], `inventory "${k}"`).toBeGreaterThanOrEqual(0);
      } else {
        // Only pre-placed mirrors/splitters may change, and only by rotating.
        expect(isRotatable(before) && isRotatable(ch) && inventoryKeyOf(before) === inventoryKeyOf(ch)).toBe(true);
      }
    }
  });

  it('agrees with the original generator engine (gen.cjs)', () => {
    const solved = applySolution(level.grid, steps);
    expect(gen.solve(solved, doors).win).toBe(true);
    expect(gen.solve(toCells(level.grid), doors).win).toBe(false);
  });
});
