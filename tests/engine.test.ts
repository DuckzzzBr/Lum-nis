import { describe, expect, it } from 'vitest';
import { evaluate, rotated, traceBeams, type DoorMap } from '../src/core/index.ts';

/** Build a 10x7 board from up to 7 short rows; missing cells are empty. */
function board(...rows: string[]): string[] {
  const out: string[] = [];
  for (let y = 0; y < 7; y++) out.push((rows[y] ?? '').padEnd(10, '.'));
  return out;
}
const run = (rows: string[], doors: DoorMap = {}) => evaluate(rows, doors);
const color = (rows: string[], x: number, y: number) => traceBeams(rows).arrivals.get(`${x},${y}`);

describe('straight beams', () => {
  it('lights a white target in line with the source', () => {
    expect(run(board('', '', '', '>....w')).won).toBe(true);
  });
  it('is stopped by walls, other sources and the board edge', () => {
    expect(run(board('', '', '', '>..#.w')).won).toBe(false);
    expect(run(board('', '', '', '>..<.w')).won).toBe(false);
    const t = traceBeams(board('>'));
    expect(t.ends).toEqual([{ x: 9, y: 0, dir: 0, color: 7, beam: 0, kind: 'edge' }]);
  });
  it('needs at least one target to win', () => {
    expect(run(board('>')).won).toBe(false);
  });
});

describe('mirrors', () => {
  // Each case: source direction, mirror, expected exit direction (as a target cell).
  it.each([
    ['/ turns a rightward beam up', board('', '...w', '', '>..', ''), 3, 3, '/'],
    ['x turns a rightward beam down', board('', '', '', '>..', '', '...w'), 3, 3, 'x'],
    ['/ turns a downward beam left', board('...v', '', '', 'w..', ''), 3, 3, '/'],
    ['x turns a downward beam right', board('...v', '', '', '......w'), 3, 3, 'x'],
    ['/ turns a leftward beam down', board('', '', '', '......<', '', '...w'), 3, 3, '/'],
    ['x turns a leftward beam up', board('', '...w', '', '......<'), 3, 3, 'x'],
    ['/ turns an upward beam right', board('', '', '', '......w', '', '', '...^'), 3, 3, '/'],
    ['x turns an upward beam left', board('', '', '', 'w', '', '', '...^'), 3, 3, 'x'],
  ])('%s', (_name, rows, x, y, mirror) => {
    const b = rows.map((r) => r.split(''));
    b[y]![x] = mirror;
    expect(evaluate(b).won).toBe(true);
    b[y]![x] = rotated(mirror);
    expect(evaluate(b).won).toBe(false);
  });
});

describe('prism', () => {
  it('splits white light: red left, green straight, blue right', () => {
    const rows = board('', '...r', '', '>..P..g', '', '...b');
    expect(run(rows).won).toBe(true);
    expect(color(rows, 3, 1)).toBe(1);
    expect(color(rows, 6, 3)).toBe(2);
    expect(color(rows, 3, 5)).toBe(4);
  });
  it('only emits the colours that reach it', () => {
    // Yellow light (R+G) through the prism: no blue branch.
    const t = traceBeams(board('', '...r', '', '>Y.P..g', '', '...b'));
    expect(t.arrivals.get('3,5')).toBeUndefined();
    expect(t.arrivals.get('3,1')).toBe(1);
  });
});

describe('colour mixing', () => {
  it('adds colours arriving at the same target (red + green = yellow)', () => {
    // Red alone arrives as red.
    const rows = board('', '', '', '>R...y', '', '', '');
    expect(color(rows, 5, 3)).toBe(1);
    // A second source supplies green through a G filter from the right.
    const m = board('', '', '', '>R...y...<', '', '', '').map((r) => r.split(''));
    m[3]![8] = 'G';
    expect(evaluate(m).won).toBe(true);
    expect(traceBeams(m).arrivals.get('5,3')).toBe(3);
  });
  it('requires the exact colour: white is not accepted by a yellow target', () => {
    expect(run(board('', '', '', '>....y')).won).toBe(false);
  });
});

describe('filters', () => {
  it.each([
    ['R', 'r'],
    ['G', 'g'],
    ['B', 'b'],
    ['Y', 'y'],
    ['C', 'c'],
    ['M', 'm'],
  ])('filter %s turns white into %s', (f, t) => {
    expect(run(board('', '', '', `>.${f}..${t}`)).won).toBe(true);
  });
  it('kills the beam when no colour survives', () => {
    const t = traceBeams(board('', '', '', '>R.G..w'));
    expect(t.arrivals.size).toBe(0);
  });
});

describe('beam splitter', () => {
  it('passes the beam through and also reflects it', () => {
    const rows = board('', '...w', '', '>..q..w');
    expect(run(rows).won).toBe(true);
    const z = board('', '', '', '>..z..w', '', '...w');
    expect(run(z).won).toBe(true);
  });
});

describe('crystals', () => {
  it('fail the level when any light touches them', () => {
    const rows = board('', '...k', '', '>..q..w');
    const e = run(rows);
    expect(e.hitCrystals.has('3,1')).toBe(true);
    expect(e.won).toBe(false);
  });
});

describe('doors', () => {
  it('open when every target of their colour is lit', () => {
    const rows = board('', '', '', '>....r', '', '>.D..w');
    // Red target is never lit (white light), so door D (red) stays shut.
    expect(run(rows, { D: 'r' }).open.D).toBe(false);
    const lit = board('', '', '', '>R...r', '', '>.D..w');
    const e = run(lit, { D: 'r' });
    expect(e.open.D).toBe(true);
    expect(e.won).toBe(true);
  });
  it('chain: one door lets light reach the target that opens the next', () => {
    const rows = board('', '>R...r', '', '>.D..g', '', '>.E..b', '');
    const m = rows.map((r) => r.split(''));
    m[3]![1] = 'G';
    m[5]![1] = 'B';
    const e = evaluate(m, { D: 'r', E: 'g' });
    expect(e.open).toEqual({ D: true, E: true });
    expect(e.won).toBe(true);
    expect(e.oscillating).toBe(false);
  });
  it('stays shut (and stable) when it blocks the light that would open it', () => {
    const e = run(board('', '', '', '>..D.w'), { D: 'w' });
    expect(e.won).toBe(false);
    expect(e.open.D).toBe(false);
    expect(e.oscillating).toBe(false);
  });
  it('reports oscillation when opening a door un-lights its own target', () => {
    // Red lights r, so D opens; green then also reaches r (now yellow), so D closes again.
    const e = run(board('', '', '', '>R...r.DG<'), { D: 'r' });
    expect(e.oscillating).toBe(true);
    expect(e.won).toBe(false);
  });
});

describe('budgets', () => {
  it('flags truncation when the beam budget runs out', () => {
    const t = traceBeams(board('', '', '', '>.q.q.q.q'), {}, {}, { maxBeams: 2 });
    expect(t.truncated).toBe(true);
  });
});
