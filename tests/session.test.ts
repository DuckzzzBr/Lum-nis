import { describe, expect, it } from 'vitest';
import { evaluate, PuzzleSession } from '../src/core/index.ts';
import { levels } from '../src/data/index.ts';

const level = {
  name: 't',
  info: 't',
  grid: ['..........', '..x.......', '..........', '>.........', '..........', '..........', '..........'],
  inv: { m: 2, R: 1 },
};

describe('PuzzleSession', () => {
  it('places the selected piece on an empty cell and spends inventory', () => {
    const s = new PuzzleSession(level);
    s.pick('m');
    expect(s.click(4, 3)).toMatchObject({ kind: 'place', after: '/' });
    expect(s.grid[3]![4]).toBe('/');
    expect(s.inv.m).toBe(1);
    expect(s.tool).toBe('m');
    s.click(5, 3);
    expect(s.inv.m).toBe(0);
    expect(s.tool).toBeNull(); // deselected when the stock runs out
    expect(s.moves).toBe(2);
  });

  it('rotates mirrors (pre-placed or placed) when clicked without a matching tool', () => {
    const s = new PuzzleSession(level);
    expect(s.click(2, 1)).toMatchObject({ kind: 'rotate', before: 'x', after: '/' });
    s.pick('R');
    s.click(6, 3);
    expect(s.click(6, 3)).toBeNull(); // filters do not rotate
  });

  it('removes only pieces the player placed, returning them to the inventory', () => {
    const s = new PuzzleSession(level);
    s.pick('m');
    s.click(4, 3);
    s.click(4, 3); // rotate it to x
    s.pick('del');
    expect(s.click(2, 1)).toBeNull(); // pre-placed: cannot be removed
    expect(s.click(4, 3)).toMatchObject({ kind: 'remove', before: 'x' });
    expect(s.inv.m).toBe(2);
    expect(s.grid[3]![4]).toBe('.');
  });

  it('ignores clicks that change nothing, and clicks outside the board', () => {
    const s = new PuzzleSession(level);
    expect(s.click(0, 3)).toBeNull(); // source
    expect(s.click(9, 9)).toBeNull();
    expect(s.moves).toBe(0);
  });

  it('pick toggles the selection', () => {
    const s = new PuzzleSession(level);
    s.pick('m');
    s.pick('m');
    expect(s.tool).toBeNull();
  });

  it('reproduces every known solution through clicks, like a player would', () => {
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
        expect(s.grid[y]![x], `${lv.id} at ${x},${y}`).toBe(ch);
      }
      expect(evaluate(s.grid, lv.doors).won, lv.id).toBe(true);
    }
  });
});
