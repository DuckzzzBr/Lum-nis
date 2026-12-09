import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { applySolution, evaluate, toCells } from '../src/core/index.ts';
import { levels } from '../src/data/index.ts';
import { levelSchema } from '../src/data/schema.ts';
import { formatLevel, levelPath, listLevelIds, readCampaign } from '../tools/level-files.ts';

// The original generator, kept as an independent reference implementation.
const gen = createRequire(import.meta.url)('../tools/gen.cjs') as {
  solve: (g: string[][], doors: Record<string, string>) => { win: boolean };
};

describe('campaign', () => {
  it('has 30 levels', () => {
    expect(levels).toHaveLength(30);
  });
  it('lists every level file exactly once', () => {
    const campaign = readCampaign();
    expect(new Set(campaign).size).toBe(campaign.length);
    expect([...campaign].sort()).toEqual(listLevelIds().sort());
  });
});

describe.each(levels.map((level, i) => ({ n: i + 1, level })))('level $n: $level.id', ({ level }) => {
  const doors = level.doors ?? {};

  it('matches the schema', () => {
    const r = levelSchema.safeParse(level);
    expect(r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)).toEqual([]);
  });

  it('file name matches id and the file is canonically formatted', () => {
    expect(readFileSync(levelPath(level.id), 'utf8')).toBe(formatLevel(level));
  });

  it('does not start solved', () => {
    expect(evaluate(level.grid, doors).won).toBe(false);
  });

  it('is completed by its known solution', () => {
    const e = evaluate(applySolution(level.grid, level.solution), doors);
    expect(e.won).toBe(true);
    expect(e.trace.truncated).toBe(false);
    expect(e.oscillating).toBe(false);
  });

  it('agrees with the original generator engine (gen.cjs)', () => {
    expect(gen.solve(applySolution(level.grid, level.solution), doors).win).toBe(true);
    expect(gen.solve(toCells(level.grid), doors).win).toBe(false);
  });
});

describe('schema rejects broken levels', () => {
  const base = levels[0]!;
  const issues = (lv: unknown) => {
    const r = levelSchema.safeParse(lv);
    return r.success ? [] : r.error.issues.map((i) => i.message);
  };
  it('unknown board characters', () => {
    expect(
      issues({ ...base, grid: base.grid.map((r, y) => (y === 0 ? '@' + r.slice(1) : r)) }),
    ).toContainEqual(expect.stringContaining('unknown character'));
  });
  it('wrong board size', () => {
    expect(issues({ ...base, grid: base.grid.slice(1) }).length).toBeGreaterThan(0);
  });
  it('doors without colour, and solutions beyond the inventory', () => {
    const g = base.grid.map((r, y) => (y === 6 ? 'D' + r.slice(1) : r));
    expect(issues({ ...base, grid: g })).toContainEqual(expect.stringContaining('has no colour'));
    expect(issues({ ...base, solution: [...base.solution, [0, 0, 'x']] })).toContainEqual(
      expect.stringContaining('more "m"'),
    );
  });
});
