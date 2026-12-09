import { EMPTY, inventoryKeyOf, isRotatable, placedCharOf, rotated } from './constants.ts';
import type { Level } from './level.ts';
import { toCells } from './level.ts';

/** What the player has selected in the tray: an inventory key, the remove tool, or nothing. */
export type Tool = string | 'del' | null;

export type MoveKind = 'place' | 'rotate' | 'remove';

/** One applied move, enough to undo it. */
export interface Move {
  kind: MoveKind;
  x: number;
  y: number;
  /** Cell content before and after. */
  before: string;
  after: string;
}

/**
 * Mutable state of one attempt at a level, with no DOM. The click rules are the
 * prototype's: with the remove tool, take back a piece you placed; with a piece selected,
 * place it on an empty cell; otherwise clicking a mirror or splitter rotates it.
 */
export class PuzzleSession {
  readonly grid: string[][];
  readonly inv: Record<string, number>;
  /** "x,y" of cells holding pieces the player placed (only these can be removed). */
  readonly placed = new Set<string>();
  tool: Tool = null;
  /** Applied moves, oldest first (undo pops from here). */
  private readonly history: Move[] = [];
  /** Undone moves, most recent last (redo pops from here). */
  private readonly future: Move[] = [];

  /** Net number of actions: undo takes one back, redo adds it again. */
  get moves(): number {
    return this.history.length;
  }
  get canUndo(): boolean {
    return this.history.length > 0;
  }
  get canRedo(): boolean {
    return this.future.length > 0;
  }

  constructor(readonly level: Level) {
    this.grid = toCells(level.grid);
    this.inv = { ...(level.inv ?? {}) };
  }

  /** Toggle a tray selection (selecting the current tool again clears it). */
  pick(tool: Exclude<Tool, null>): void {
    this.tool = this.tool === tool ? null : tool;
  }

  /** Apply the player's click on (x, y). Returns the move made, or null if nothing changed. */
  click(x: number, y: number): Move | null {
    const row = this.grid[y];
    const ch = row?.[x];
    if (row === undefined || ch === undefined) return null;
    const k = `${x},${y}`;

    if (this.tool === 'del') {
      if (!this.placed.has(k)) return null;
      const key = inventoryKeyOf(ch);
      this.inv[key] = (this.inv[key] ?? 0) + 1;
      row[x] = EMPTY;
      this.placed.delete(k);
      return this.record({ kind: 'remove', x, y, before: ch, after: EMPTY });
    }
    if (ch === EMPTY && this.tool && (this.inv[this.tool] ?? 0) > 0) {
      const after = placedCharOf(this.tool);
      row[x] = after;
      this.placed.add(k);
      this.inv[this.tool]!--;
      if (this.inv[this.tool]! < 1) this.tool = null;
      return this.record({ kind: 'place', x, y, before: ch, after });
    }
    if (isRotatable(ch)) {
      const after = rotated(ch);
      row[x] = after;
      return this.record({ kind: 'rotate', x, y, before: ch, after });
    }
    return null;
  }

  /** Take back the last move. Returns it, or null if there is nothing to undo. */
  undo(): Move | null {
    const m = this.history.pop();
    if (!m) return null;
    this.revert(m);
    this.future.push(m);
    return m;
  }

  /** Re-apply the last undone move. */
  redo(): Move | null {
    const m = this.future.pop();
    if (!m) return null;
    this.apply(m);
    this.history.push(m);
    return m;
  }

  private apply(m: Move): void {
    const k = `${m.x},${m.y}`;
    this.grid[m.y]![m.x] = m.after;
    if (m.kind === 'place') {
      this.placed.add(k);
      this.spend(inventoryKeyOf(m.after), -1);
    } else if (m.kind === 'remove') {
      this.placed.delete(k);
      this.spend(inventoryKeyOf(m.before), 1);
    }
  }

  private revert(m: Move): void {
    const k = `${m.x},${m.y}`;
    this.grid[m.y]![m.x] = m.before;
    if (m.kind === 'place') {
      this.placed.delete(k);
      this.spend(inventoryKeyOf(m.after), 1);
    } else if (m.kind === 'remove') {
      this.placed.add(k);
      this.spend(inventoryKeyOf(m.before), -1);
    }
  }

  private spend(key: string, delta: number): void {
    this.inv[key] = (this.inv[key] ?? 0) + delta;
    if (this.tool === key && this.inv[key]! < 1) this.tool = null;
  }

  private record(m: Move): Move {
    this.history.push(m);
    this.future.length = 0;
    return m;
  }
}
