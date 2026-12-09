import { describe, expect, it } from 'vitest';
import { PuzzleSession, evaluate } from '../src/core/index.ts';
import { nextHintStep, parOf, starsFor } from '../src/core/scoring.ts';
import { levels } from '../src/data/index.ts';

describe('par and stars', () => {
  it('par counts the clicks of the known solution', () => {
    const lv = {
      grid: ['>....', '.....'],
      solution: [
        [1, 0, '/'],
        [2, 0, 'x'],
      ] as [number, number, string][],
    };
    expect(parOf(lv)).toBe(3);
    expect(parOf({ ...lv, par: 7 })).toBe(7);
  });
  it('every campaign level has a positive par', () => {
    for (const lv of levels) expect(parOf(lv), lv.id).toBeGreaterThan(0);
  });
  it('awards stars by moves and caps at 2 after revealing a hint', () => {
    expect(starsFor(4, 4, false)).toBe(3);
    expect(starsFor(7, 4, false)).toBe(2);
    expect(starsFor(8, 4, false)).toBe(1);
    expect(starsFor(3, 4, true)).toBe(2);
    expect(starsFor(9, 4, true)).toBe(1);
  });
  it('playing the known solution reaches 3 stars on every level', () => {
    for (const lv of levels) {
      const s = new PuzzleSession(lv);
      for (const [x, y, ch] of lv.solution) {
        const cur = s.grid[y]![x]!;
        if (cur === ch) continue;
        if (cur === '.') {
          const key = ch === '/' || ch === 'x' ? 'm' : ch === 'q' || ch === 'z' ? 's' : ch;
          if (s.tool !== key) s.pick(key);
          s.click(x, y);
          if (ch === 'x' || ch === 'z') s.click(x, y);
        } else s.click(x, y);
      }
      expect(evaluate(s.grid, lv.doors).won, lv.id).toBe(true);
      expect(starsFor(s.moves, parOf(lv), false), lv.id).toBe(3);
    }
  });
});

describe('hints', () => {
  it('points at the first unmatched solution step, then null when solved', () => {
    const lv = levels[0]!;
    const s = new PuzzleSession(lv);
    expect(nextHintStep(lv, s.grid)).toEqual(lv.solution[0]);
    for (const [x, y, ch] of lv.solution) s.grid[y]![x] = ch;
    expect(nextHintStep(lv, s.grid)).toBeNull();
  });
});

describe('undo / redo', () => {
  const level = {
    name: 't',
    info: 't',
    grid: ['..........', '..x.......', '..........', '>.........', '..........', '..........', '..........'],
    inv: { m: 1 },
  };
  it('undoes and redoes placements, rotations and removals, restoring inventory', () => {
    const s = new PuzzleSession(level);
    s.pick('m');
    s.click(4, 3); // place
    s.click(4, 3); // rotate
    s.click(2, 1); // rotate fixed
    s.pick('del');
    s.click(4, 3); // remove
    expect(s.moves).toBe(4);
    expect(s.inv.m).toBe(1);
    s.undo(); // un-remove
    expect(s.grid[3]![4]).toBe('x');
    expect(s.inv.m).toBe(0);
    expect(s.placed.has('4,3')).toBe(true);
    s.undo(); // un-rotate fixed
    expect(s.grid[1]![2]).toBe('x');
    s.undo(); // un-rotate
    s.undo(); // un-place
    expect(s.grid[3]![4]).toBe('.');
    expect(s.inv.m).toBe(1);
    expect(s.moves).toBe(0);
    expect(s.undo()).toBeNull();
    s.redo();
    s.redo();
    expect(s.grid[3]![4]).toBe('x');
    expect(s.moves).toBe(2);
  });
  it('a new move clears the redo stack', () => {
    const s = new PuzzleSession(level);
    s.click(2, 1);
    s.undo();
    expect(s.canRedo).toBe(true);
    s.click(2, 1);
    expect(s.canRedo).toBe(false);
  });
});
