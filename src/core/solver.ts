import { COLS, EMPTY, isRotatable, rotated } from './constants.ts';
import { evaluate } from './evaluate.ts';
import type { Level, SolutionStep } from './level.ts';
import { toCells } from './level.ts';
import { traceBeams, type TraceOptions } from './trace.ts';

export interface SolveOptions extends TraceOptions {
  /** Stop after this many distinct winning boards. */
  maxSolutions?: number;
  /** Stop after visiting this many search nodes. */
  maxNodes?: number;
}

export interface SolveReport {
  solutions: SolutionStep[][];
  nodes: number;
  /** True when the node budget ran out: the count of solutions is a lower bound. */
  exhausted: boolean;
}

const placeVariants = (key: string): string[] => (key === 'm' ? ['/', 'x'] : key === 's' ? ['q', 'z'] : [key]);

/**
 * Depth-first search over (a) orientations of pre-placed mirrors/splitters and (b) inventory
 * placements on empty cells that some beam reaches (with every door treated as open).
 * Expanded states are memoised, so different orders of the same placements cost one visit.
 * A board counts as a solution as soon as it wins, even if inventory is left over.
 */
export function solveLevel(level: Level, opts: SolveOptions = {}): SolveReport {
  const maxSolutions = opts.maxSolutions ?? 1;
  const maxNodes = opts.maxNodes ?? 200_000;
  const doors = level.doors ?? {};
  const allOpen = Object.fromEntries(Object.keys(doors).map((d) => [d, true]));
  const base = toCells(level.grid);

  const rotatable: [number, number][] = [];
  base.forEach((row, y) => row.forEach((ch, x) => isRotatable(ch) && rotatable.push([x, y])));
  const items = Object.entries(level.inv ?? {})
    .flatMap(([k, n]) => Array<string>(n).fill(k))
    .sort();

  const seen = new Set<string>();
  const solutions: SolutionStep[][] = [];
  let nodes = 0;
  let exhausted = false;

  const record = (g: string[][]) => {
    const sig = g.map((r) => r.join('')).join('|');
    if (seen.has(sig)) return;
    seen.add(sig);
    const steps: SolutionStep[] = [];
    g.forEach((row, y) => row.forEach((ch, x) => ch !== base[y]![x] && steps.push([x, y, ch])));
    solutions.push(steps);
  };

  const done = () => exhausted || solutions.length >= maxSolutions;

  // Boards already expanded (with the inventory left), so permutations are explored once.
  const visited = new Set<string>();

  function dfs(g: string[][], rest: readonly string[]) {
    if (done()) return;
    const state = g.map((r) => r.join('')).join('|') + '#' + rest.join('');
    if (visited.has(state)) return;
    visited.add(state);
    if (++nodes > maxNodes) {
      exhausted = true;
      return;
    }
    if (evaluate(g, doors, opts).won) {
      record(g);
      return;
    }
    if (!rest.length) return;
    // Cells reachable now; a piece may only go where light can arrive.
    const reach = new Set<number>();
    for (const c of traceBeams(g, doors, allOpen, opts).cells)
      if (g[c.y]![c.x] === EMPTY) reach.add(c.y * COLS + c.x);
    for (const kind of new Set(rest)) {
      const i = rest.indexOf(kind);
      const tail = [...rest.slice(0, i), ...rest.slice(i + 1)];
      for (const idx of reach) {
        const x = idx % COLS;
        const y = (idx - x) / COLS;
        for (const ch of placeVariants(kind)) {
          g[y]![x] = ch;
          dfs(g, tail);
          g[y]![x] = EMPTY;
          if (done()) return;
        }
      }
    }
  }

  for (let mask = 0; mask < 1 << rotatable.length && !done(); mask++) {
    const g = base.map((r) => r.slice());
    rotatable.forEach(([x, y], i) => {
      if ((mask >> i) & 1) g[y]![x] = rotated(g[y]![x]!);
    });
    dfs(g, items);
  }
  return { solutions, nodes, exhausted };
}
