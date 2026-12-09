/** The campaign's difficulty curve, as designed in tools/campaign-plan.ts. */
import { describe, expect, it } from 'vitest';
import { mechanicsOf } from '../src/core/metrics.ts';
import { parOf } from '../src/core/scoring.ts';
import { levels } from '../src/data/index.ts';

const WORLDS = ['pomar', 'lagoa', 'colina', 'observatorio'] as const;
const byWorld = WORLDS.map((w) => levels.filter((l) => l.world === w));
const avgPar = (ls: typeof levels) => ls.reduce((a, l) => a + parOf(l), 0) / ls.length;

describe('campaign curve', () => {
  it('has 30 levels across the four worlds, in world order', () => {
    expect(levels).toHaveLength(30);
    expect(byWorld.map((w) => w.length)).toEqual([8, 8, 7, 7]);
    expect(levels.map((l) => l.world)).toEqual(byWorld.flatMap((w) => w.map((l) => l.world)));
  });

  it('gets harder from world to world', () => {
    const pars = byWorld.map(avgPar);
    for (let i = 1; i < pars.length; i++) expect(pars[i]!).toBeGreaterThan(pars[i - 1]!);
  });

  it('starts with one mirror and ends with the hardest level', () => {
    expect(parOf(levels[0]!)).toBe(1);
    const last = parOf(levels.at(-1)!);
    for (const l of levels) expect(parOf(l)).toBeLessThanOrEqual(last);
  });

  it('introduces each mechanic before mixing it with others', () => {
    const firstSeen = new Map<string, number>();
    levels.forEach((l, i) => {
      for (const m of mechanicsOf(l)) if (!firstSeen.has(m)) firstSeen.set(m, i);
    });
    const intro = (m: string) => levels[firstSeen.get(m)!]!;
    expect(intro('prism').id).toBe('prisma');
    expect(intro('filter').id).toBe('filtro');
    expect(intro('splitter').id).toBe('divisor');
    expect(intro('crystal').id).toBe('cristais');
    expect(intro('door').id).toBe('porta');
  });
});
