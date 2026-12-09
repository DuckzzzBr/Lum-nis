/**
 * Level file schema. Used by tests and tools only (zod is a dev dependency and must not
 * be imported by game code). Structural checks come from zod; rule checks (allowed
 * characters, doors, solution legality) are in the superRefine below.
 */
import { z } from 'zod';
import {
  COLS,
  ROWS,
  DOOR_CHARS,
  FILTER_MASK,
  TARGET_MASK,
  inventoryKeyOf,
  isRotatable,
} from '../core/constants.ts';

const BOARD_CHARS = new Set(['.', '#', 'k', '>', 'v', '<', '^', '/', 'x', 'q', 'z', 'P', ...DOOR_CHARS]);
for (const c of Object.keys(FILTER_MASK)) BOARD_CHARS.add(c);
for (const c of Object.keys(TARGET_MASK)) BOARD_CHARS.add(c);

const INVENTORY_KEYS = ['m', 's', 'P', ...Object.keys(FILTER_MASK)] as const;
const TARGET_LETTERS = Object.keys(TARGET_MASK) as [string, ...string[]];

export const WORLDS = ['pomar', 'lagoa', 'colina', 'observatorio'] as const;

const step = z.tuple([
  z
    .number()
    .int()
    .min(0)
    .max(COLS - 1),
  z
    .number()
    .int()
    .min(0)
    .max(ROWS - 1),
  z.string().length(1),
]);

export const levelSchema = z
  .object({
    /** Stable identifier, independent of the order in the campaign. */
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: z.string().min(1),
    /** Intro text shown above the board. */
    info: z.string().min(1),
    world: z.enum(WORLDS).optional(),
    grid: z.array(z.string().length(COLS)).length(ROWS),
    inv: z.partialRecord(z.enum(INVENTORY_KEYS), z.number().int().positive()).optional(),
    doors: z.partialRecord(z.enum(DOOR_CHARS), z.enum(TARGET_LETTERS)).optional(),
    /** A verified solution: [x, y, char] moves applied to the starting grid. */
    solution: z.array(step).min(1),
    /** Progressive hints: first a nudge, then a near-giveaway. */
    hints: z.tuple([z.string().min(1), z.string().min(1)]).optional(),
    /** Move target for three stars. */
    par: z.number().int().positive().optional(),
    /** Where the level came from (generator seed and spec), for reproducibility. */
    origin: z
      .object({ tool: z.string(), seed: z.number().int(), spec: z.record(z.string(), z.unknown()) })
      .optional(),
  })
  .strict()
  .superRefine((lv, ctx) => {
    const issue = (message: string, path: (string | number)[] = []) =>
      ctx.addIssue({ code: 'custom', message, path });

    lv.grid.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (!BOARD_CHARS.has(ch)) issue(`unknown character "${ch}" at ${x},${y}`, ['grid', y]);
      }),
    );
    const flat = lv.grid.join('');
    if (!/[>v<^]/.test(flat)) issue('the level has no light source', ['grid']);
    if (![...flat].some((c) => c in TARGET_MASK)) issue('the level has no target', ['grid']);

    for (const d of DOOR_CHARS) {
      const onBoard = flat.includes(d);
      const declared = lv.doors?.[d] !== undefined;
      if (onBoard && !declared) issue(`door ${d} is on the board but has no colour`, ['doors']);
      if (declared && !onBoard) issue(`door ${d} has a colour but is not on the board`, ['doors']);
      const colour = lv.doors?.[d];
      if (colour && !flat.includes(colour))
        issue(`door ${d} opens on "${colour}" but no such target exists`, ['doors', d]);
    }

    const left: Record<string, number | undefined> = { ...lv.inv };
    lv.solution.forEach(([x, y, ch], i) => {
      const before = lv.grid[y]![x]!;
      if (before === ch) return;
      if (before === '.') {
        const k = inventoryKeyOf(ch);
        left[k] = (left[k] ?? 0) - 1;
        if (left[k]! < 0) issue(`solution uses more "${k}" than the inventory has`, ['solution', i]);
      } else if (!(isRotatable(before) && isRotatable(ch) && inventoryKeyOf(before) === inventoryKeyOf(ch))) {
        issue(`solution changes fixed piece "${before}" at ${x},${y} into "${ch}"`, ['solution', i]);
      }
    });
  });

export type LevelFile = z.infer<typeof levelSchema>;
