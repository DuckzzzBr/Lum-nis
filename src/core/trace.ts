import {
  COLS,
  CRYSTAL,
  DX,
  DY,
  FILTER_MASK,
  MIRROR,
  ROWS,
  SOURCE_DIR,
  SPLITTER_AXIS,
  TARGET_MASK,
  WALL,
  WHITE,
  type Dir,
} from './constants.ts';

/** Any grid whose rows can be indexed by column: string[] rows or string[][] rows. */
export type GridView = ReadonlyArray<string | ReadonlyArray<string>>;
/** Door letter -> target colour letter that opens it. */
export type DoorMap = Readonly<Record<string, string>>;
export type OpenDoors = Readonly<Record<string, boolean>>;

export interface TraceOptions {
  /** Maximum number of beams (sources + branches) processed. The prototype game used 80. */
  maxBeams?: number;
  /** Maximum cells a single beam advances. */
  maxSteps?: number;
}

/** A drawn piece of beam, in cell units: the centre of cell (x, y) is (x + 0.5, y + 0.5). */
export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
}

export interface BeamCell {
  x: number;
  y: number;
  color: number;
  beam: number;
}

export interface BeamEnd {
  x: number;
  y: number;
  dir: Dir;
  color: number;
  beam: number;
  kind: 'edge' | 'wall';
}

export interface TraceResult {
  segments: Segment[];
  /** "x,y" of every target or crystal hit -> OR of the colours that arrived. */
  arrivals: Map<string, number>;
  /** Every cell a beam entered, in order (used by the generator and the solver). */
  cells: BeamCell[];
  /** Beams that left the board or were stopped by a wall, source or closed door. */
  ends: BeamEnd[];
  /** True when the beam budget ran out with beams still queued. */
  truncated: boolean;
}

export const DEFAULT_MAX_BEAMS = 80;
export const DEFAULT_MAX_STEPS = 120;

export const cellAt = (grid: GridView, x: number, y: number): string => grid[y]?.[x] ?? '';
export const key = (x: number, y: number): string => `${x},${y}`;

interface Beam {
  x: number;
  y: number;
  d: Dir;
  c: number;
  id: number;
}

/**
 * Follow every beam from every source. Faithful to the prototype's `trace()`:
 * beams are processed breadth-first and stop at targets, crystals, prisms, walls,
 * sources, closed doors and the board edge.
 */
export function traceBeams(
  grid: GridView,
  doors: DoorMap = {},
  open: OpenDoors = {},
  opts: TraceOptions = {},
): TraceResult {
  const maxBeams = opts.maxBeams ?? DEFAULT_MAX_BEAMS;
  const maxSteps = opts.maxSteps ?? DEFAULT_MAX_STEPS;
  const segments: Segment[] = [];
  const arrivals = new Map<string, number>();
  const cells: BeamCell[] = [];
  const ends: BeamEnd[] = [];
  const queue: Beam[] = [];
  let nextId = 0;

  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const d = SOURCE_DIR[cellAt(grid, x, y)];
      if (d !== undefined) queue.push({ x, y, d, c: WHITE, id: nextId++ });
    }

  let processed = 0;
  while (queue.length && processed < maxBeams) {
    processed++;
    const beam = queue.shift()!;
    let { x, y, d, c } = beam;
    let sx = x + 0.5;
    let sy = y + 0.5;
    const segTo = (tx: number, ty: number) => segments.push({ x1: sx, y1: sy, x2: tx, y2: ty, color: c });
    const toCentre = (nx: number, ny: number) => segTo(nx + 0.5, ny + 0.5);
    const stopAtEdge = (kind: BeamEnd['kind']) => {
      segTo(x + 0.5 + DX[d]! * 0.5, y + 0.5 + DY[d]! * 0.5);
      ends.push({ x, y, dir: d, color: c, beam: beam.id, kind });
    };

    for (let step = 0; step < maxSteps; step++) {
      const nx = x + DX[d]!;
      const ny = y + DY[d]!;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
        stopAtEdge('edge');
        break;
      }
      const ch = cellAt(grid, nx, ny);
      if (ch === WALL || ch in SOURCE_DIR || (ch in doors && !open[ch])) {
        stopAtEdge('wall');
        break;
      }
      cells.push({ x: nx, y: ny, color: c, beam: beam.id });

      if (ch in TARGET_MASK || ch === CRYSTAL) {
        toCentre(nx, ny);
        const k = key(nx, ny);
        arrivals.set(k, (arrivals.get(k) ?? 0) | c);
        break;
      }
      const axis = SPLITTER_AXIS[ch];
      if (axis) {
        toCentre(nx, ny);
        queue.push({ x: nx, y: ny, d: MIRROR[axis]![d]!, c, id: nextId++ });
        x = nx;
        y = ny;
        sx = x + 0.5;
        sy = y + 0.5;
        continue;
      }
      const filter = FILTER_MASK[ch];
      if (filter !== undefined) {
        toCentre(nx, ny);
        c &= filter;
        if (!c) break;
        x = nx;
        y = ny;
        sx = x + 0.5;
        sy = y + 0.5;
        continue;
      }
      const mirror = MIRROR[ch];
      if (mirror) {
        toCentre(nx, ny);
        d = mirror[d]!;
        x = nx;
        y = ny;
        sx = x + 0.5;
        sy = y + 0.5;
        continue;
      }
      if (ch === 'P') {
        toCentre(nx, ny);
        // Red bends left, green goes straight, blue bends right.
        if (c & 1) queue.push({ x: nx, y: ny, d: ((d + 3) % 4) as Dir, c: 1, id: nextId++ });
        if (c & 2) queue.push({ x: nx, y: ny, d, c: 2, id: nextId++ });
        if (c & 4) queue.push({ x: nx, y: ny, d: ((d + 1) % 4) as Dir, c: 4, id: nextId++ });
        break;
      }
      x = nx;
      y = ny;
    }
  }

  return { segments, arrivals, cells, ends, truncated: queue.length > 0 };
}
