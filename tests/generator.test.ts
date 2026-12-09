import { describe, expect, it } from 'vitest';
import { applySolution, evaluate } from '../src/core/index.ts';
import { generate, makeLevel, type GenSpec } from '../src/core/generator.ts';
import { solveLevel } from '../src/core/solver.ts';
import { levels } from '../src/data/index.ts';
import { levelSchema } from '../src/data/schema.ts';
import { toLevelData } from '../src/core/generator.ts';

describe('generator', () => {
  const generated = levels.filter((l) => l.origin?.tool === 'gen.js');

  it.each(generated.map((l) => [l.id, l] as const))(
    'reproduces %s from its seed (gen.cjs parity)',
    (_id, level) => {
      const L = makeLevel(level.origin!.spec as unknown as GenSpec, level.origin!.seed, { maxBeams: 150 });
      expect(L).not.toBeNull();
      expect(L!.grid).toEqual(level.grid);
      expect(L!.inv).toEqual(level.inv ?? {});
      expect(L!.doors).toEqual(level.doors ?? {});
      expect(L!.solution).toEqual(level.solution);
    },
  );

  it('produces valid, solvable, non-trivial levels with the game budget', () => {
    const spec: GenSpec = { src: 2, walls: 3, pm: 2, im: 2, is: 1, crystals: 2, targets: 3, mix: 1 };
    for (const seed of [1000, 2000, 3000]) {
      const g = generate(spec, seed, { maxAttempts: 5000 });
      expect(g, `seed ${seed}`).not.toBeNull();
      const lv = toLevelData(g!, `gen-${seed}`, 'Teste', 'Teste');
      expect(levelSchema.safeParse(lv).success).toBe(true);
      expect(evaluate(lv.grid, lv.doors).won).toBe(false);
      expect(evaluate(applySolution(lv.grid, lv.solution), lv.doors).won).toBe(true);
    }
  });

  it('is deterministic', () => {
    const spec: GenSpec = { src: 1, walls: 2, pm: 1, im: 1, is: 1, targets: 2 };
    expect(generate(spec, 42)).toEqual(generate(spec, 42));
  });
});

describe('solver', () => {
  // Levels 26-30 (8+ pieces, many rotatable parts) exceed any exhaustive budget; their stored
  // solutions are verified in levels.test.ts instead.
  it('solves campaign levels 1-25 on its own, including 6 (the plain DFS could not)', () => {
    for (const lv of levels.slice(0, 25)) {
      const r = solveLevel(lv, { maxNodes: 60_000 });
      expect(r.solutions.length, lv.id).toBeGreaterThan(0);
      expect(evaluate(applySolution(lv.grid, r.solutions[0]!), lv.doors).won).toBe(true);
    }
  }, 60_000);
});
