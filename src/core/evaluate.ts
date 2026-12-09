import { COLS, CRYSTAL, ROWS, TARGET_MASK } from './constants.ts';
import {
  cellAt,
  key,
  traceBeams,
  type DoorMap,
  type GridView,
  type Segment,
  type TraceOptions,
  type TraceResult,
} from './trace.ts';

export interface Target {
  x: number;
  y: number;
  ch: string;
}

export interface Evaluation {
  /** All targets lit (exact colour), at least one target, and no crystal touched. */
  won: boolean;
  lit: Set<string>;
  hitCrystals: Set<string>;
  open: Record<string, boolean>;
  segments: Segment[];
  trace: TraceResult;
  /** Doors did not settle within the iteration limit (their state flips back and forth). */
  oscillating: boolean;
}

export const DOOR_ITERATIONS = 5;

export function targetsOf(grid: GridView): Target[] {
  const out: Target[] = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const ch = cellAt(grid, x, y);
      if (ch in TARGET_MASK) out.push({ x, y, ch });
    }
  return out;
}

function classify(grid: GridView, trace: TraceResult) {
  const lit = new Set<string>();
  const hitCrystals = new Set<string>();
  for (const [k, color] of trace.arrivals) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    const ch = cellAt(grid, x, y);
    if (ch === CRYSTAL) hitCrystals.add(k);
    else if (color === TARGET_MASK[ch]) lit.add(k);
  }
  return { lit, hitCrystals };
}

/**
 * Trace the board and resolve doors. A door is open when every target of its colour
 * is lit; since opening a door can change what is lit, this iterates to a fixed point
 * (same algorithm and limit as the prototype's `recalc()`).
 */
export function evaluate(grid: GridView, doors: DoorMap = {}, opts: TraceOptions = {}): Evaluation {
  const targets = targetsOf(grid);
  const doorKeys = Object.keys(doors);
  let open: Record<string, boolean> = Object.fromEntries(doorKeys.map((d) => [d, false]));
  let oscillating = true;

  for (let i = 0; i < DOOR_ITERATIONS; i++) {
    const { lit } = classify(grid, traceBeams(grid, doors, open, opts));
    const next: Record<string, boolean> = {};
    for (const d of doorKeys) {
      const need = targets.filter((t) => t.ch === doors[d]);
      next[d] = need.length > 0 && need.every((t) => lit.has(key(t.x, t.y)));
    }
    if (doorKeys.every((d) => next[d] === !!open[d])) {
      oscillating = false;
      break;
    }
    open = next;
  }

  const trace = traceBeams(grid, doors, open, opts);
  const { lit, hitCrystals } = classify(grid, trace);
  const won =
    targets.length > 0 && hitCrystals.size === 0 && targets.every((t) => lit.has(key(t.x, t.y)));
  return { won, lit, hitCrystals, open, segments: trace.segments, trace, oscillating };
}
