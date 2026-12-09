/**
 * Board alphabet and rule tables. Pure data, shared by the game, the generator and the tests.
 *
 *   > v < ^   white light sources (facing right, down, left, up)
 *   / x       mirrors ("x" is the backslash mirror)
 *   q z       beam splitters (half mirrors oriented like / and x)
 *   P         prism
 *   R G B Y C M  colour filters
 *   r g b y c m w  targets
 *   k         dark crystal (must never be hit)
 *   #         wall
 *   D E       doors (colour given by the level's `doors` map)
 *   .         empty cell
 */

export const COLS = 10;
export const ROWS = 7;

/** Direction index: 0 = right, 1 = down, 2 = left, 3 = up. */
export type Dir = 0 | 1 | 2 | 3;
export const DX: readonly number[] = [1, 0, -1, 0];
export const DY: readonly number[] = [0, 1, 0, -1];

/** Colour is a bitmask: R = 1, G = 2, B = 4. */
export const RED = 1;
export const GREEN = 2;
export const BLUE = 4;
export const WHITE = 7;

export const MIRROR: Readonly<Record<string, readonly Dir[]>> = {
  '/': [3, 2, 1, 0],
  x: [1, 0, 3, 2],
};

export const SOURCE_DIR: Readonly<Record<string, Dir>> = { '>': 0, v: 1, '<': 2, '^': 3 };

export const TARGET_MASK: Readonly<Record<string, number>> = { r: 1, g: 2, b: 4, y: 3, c: 6, m: 5, w: 7 };

export const FILTER_MASK: Readonly<Record<string, number>> = { R: 1, G: 2, B: 4, Y: 3, C: 6, M: 5 };

/** Splitters reflect like the mirror they are named after, and also let the beam through. */
export const SPLITTER_AXIS: Readonly<Record<string, '/' | 'x'>> = { q: '/', z: 'x' };

export const DOOR_CHARS = ['D', 'E'] as const;
export const CRYSTAL = 'k';
export const WALL = '#';
export const EMPTY = '.';

export const isSource = (ch: string): boolean => ch in SOURCE_DIR;
export const isTarget = (ch: string): boolean => ch in TARGET_MASK;
export const isFilter = (ch: string): boolean => ch in FILTER_MASK;
export const isMirror = (ch: string): boolean => ch in MIRROR;
export const isSplitter = (ch: string): boolean => ch in SPLITTER_AXIS;
/** Pieces the player may rotate (pre-placed or placed). */
export const isRotatable = (ch: string): boolean => isMirror(ch) || isSplitter(ch);

/** Rotating a mirror or splitter swaps its diagonal. */
export function rotated(ch: string): string {
  switch (ch) {
    case '/':
      return 'x';
    case 'x':
      return '/';
    case 'q':
      return 'z';
    case 'z':
      return 'q';
    default:
      return ch;
  }
}

/** Inventory key a board piece returns to when removed (m = mirror, s = splitter). */
export function inventoryKeyOf(ch: string): string {
  if (isMirror(ch)) return 'm';
  if (isSplitter(ch)) return 's';
  return ch;
}

/** Board character a fresh inventory piece is placed as. */
export function placedCharOf(key: string): string {
  if (key === 'm') return '/';
  if (key === 's') return 'q';
  return key;
}
