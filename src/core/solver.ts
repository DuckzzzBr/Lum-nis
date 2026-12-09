import { COLS, EMPTY, TARGET_MASK, isRotatable, rotated } from './constants.ts';
import { evaluate, targetsOf } from './evaluate.ts';
import type { Level, SolutionStep } from './level.ts';
import { toCells } from './level.ts';
import { traceBeams, type TraceOptions } from './trace.ts';

export interface SolveOptions extends TraceOptions {
  /** Stop after this many distinct winning boards. */
  maxSolutions?: number;
  /** Stop after expanding this many search states. */
  maxNodes?: number;
}

export interface SolveReport {
  solutions: SolutionStep[][];
  nodes: number;
  /** True when the node budget ran out: the count of solutions is a lower bound. */
  exhausted: boolean;
}

const placeVariants = (key: string): string[] =>
  key === 'm' ? ['/', 'x'] : key === 's' ? ['q', 'z'] : [key];

interface State {
  g: string[][];
  rest: string[];
  score: number;
}

/** Binary max-heap on score (ties: fewer pieces placed first). */
class Heap {
  private a: State[] = [];
  get size() {
    return this.a.length;
  }
  private better(i: number, j: number) {
    const x = this.a[i]!;
    const y = this.a[j]!;
    return x.score > y.score || (x.score === y.score && x.rest.length > y.rest.length);
  }
  push(s: State) {
    const a = this.a;
    a.push(s);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.better(i, p)) break;
      [a[i], a[p]] = [a[p]!, a[i]!];
      i = p;
    }
  }
  pop(): State | undefined {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length && last) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && this.better(l, m)) m = l;
        if (r < a.length && this.better(r, m)) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m]!, a[i]!];
        i = m;
      }
    }
    return top;
  }
}

/**
 * Best-first search over (a) orientations of pre-placed mirrors/splitters and (b) inventory
 * placements on empty cells that some beam reaches (every door treated as open).
 * States closer to winning (targets lit, or receiving part of their colour, no crystal hit)
 * are expanded first. Visited states are memoised, so placement order does not matter.
 * A board counts as a solution as soon as it wins, even with inventory left over.
 */
export function solveLevel(level: Level, opts: SolveOptions = {}): SolveReport {
  const maxSolutions = opts.maxSolutions ?? 1;
  const maxNodes = opts.maxNodes ?? 200_000;
  const doors = level.doors ?? {};
  const allOpen = Object.fromEntries(Object.keys(doors).map((d) => [d, true]));
  const base = toCells(level.grid);
  const targets = targetsOf(base);

  const rotatable: [number, number][] = [];
  base.forEach((row, y) => row.forEach((ch, x) => isRotatable(ch) && rotatable.push([x, y])));
  const items = Object.entries(level.inv ?? {})
    .flatMap(([k, n]) => Array<string>(n).fill(k))
    .sort();

  const solutions: SolutionStep[][] = [];
  const seen = new Set<string>();
  const sig = (g: string[][], rest: readonly string[]) =>
    g.map((r) => r.join('')).join('|') + '#' + rest.join('');
  const heap = new Heap();
  let nodes = 0;

  /** Returns null for a winning board, else a closeness score (higher is closer). */
  function score(g: string[][]): number | null {
    const e = evaluate(g, doors, opts);
    if (e.won) return null;
    let s = -10 * e.hitCrystals.size;
    for (const t of targets) {
      const got = e.trace.arrivals.get(`${t.x},${t.y}`) ?? 0;
      const want = TARGET_MASK[t.ch]!;
      if (got === want) s += 4;
      else if (got && (got & ~want) === 0) s += 1 + bits(got);
    }
    return s;
  }

  function offer(g: string[][], rest: string[]) {
    const k = sig(g, rest);
    if (seen.has(k)) return;
    seen.add(k);
    const s = score(g);
    if (s === null) {
      const steps: SolutionStep[] = [];
      g.forEach((row, y) => row.forEach((ch, x) => ch !== base[y]![x] && steps.push([x, y, ch])));
      solutions.push(steps);
      return;
    }
    heap.push({ g: g.map((r) => r.slice()), rest, score: s });
  }

  for (let mask = 0; mask < 1 << rotatable.length && solutions.length < maxSolutions; mask++) {
    const g = base.map((r) => r.slice());
    rotatable.forEach(([x, y], i) => {
      if ((mask >> i) & 1) g[y]![x] = rotated(g[y]![x]!);
    });
    offer(g, items);
  }

  while (heap.size && solutions.length < maxSolutions && nodes < maxNodes) {
    const { g, rest } = heap.pop()!;
    nodes++;
    if (!rest.length) continue;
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
          offer(g, tail);
          g[y]![x] = EMPTY;
          if (solutions.length >= maxSolutions) break;
        }
      }
    }
  }
  solutions.length = Math.min(solutions.length, maxSolutions);
  return { solutions, nodes, exhausted: solutions.length < maxSolutions && heap.size > 0 };
}

function bits(n: number): number {
  let c = 0;
  for (let v = n; v; v &= v - 1) c++;
  return c;
}
