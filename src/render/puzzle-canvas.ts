/** Canvas 2D drawing of the puzzle board (visuals unchanged from the prototype). */
import { COLS, DX, DY, FILTER_MASK, ROWS, SOURCE_DIR, TARGET_MASK } from '../core/constants.ts';
import type { Segment } from '../core/trace.ts';

/** Cell size in canvas units; the canvas is 1200x840 drawn at 2x scale. */
export const CELL = 60;
const SCALE = 2;
const HEAD_FONT = '700 15px Cinzel,Georgia,serif';

export const BEAM_COLORS: Readonly<Record<number, string>> = {
  1: '#ff4d4d',
  2: '#4dff88',
  4: '#4da6ff',
  3: '#ffe14d',
  6: '#4de8ff',
  5: '#ff4de8',
  7: '#ffffff',
};

export interface BoardView {
  grid: readonly (readonly string[])[];
  placed: ReadonlySet<string>;
  doors: Readonly<Record<string, string>>;
  open: Readonly<Record<string, boolean>>;
  segments: readonly Segment[];
  lit: ReadonlySet<string>;
  hitCrystals: ReadonlySet<string>;
  /** Cell suggested by the hint, with the piece it should hold. */
  hint?: { x: number; y: number; ch: string } | null;
  /** Selected piece shown under the pointer before placing it. */
  ghost?: { x: number; y: number; ch: string } | null;
  /** Keyboard cursor cell. */
  cursor?: { x: number; y: number } | null;
  /** Beams as they would be with the ghost piece placed, drawn faintly. */
  previewSegments?: readonly Segment[] | null;
}

export interface DrawSettings {
  readonly calm: boolean;
  readonly glow: number;
  readonly cb: boolean;
}

const color = (mask: number) => BEAM_COLORS[mask] ?? '#ffffff';

export function drawBoard(ctx: CanvasRenderingContext2D, v: BoardView, s: DrawSettings, now: number): void {
  const S = CELL;
  const t = s.calm ? 0 : now;
  const glow = s.glow / 100;
  const rr = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  };

  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 0, ROWS * S);
  bg.addColorStop(0, '#10162b');
  bg.addColorStop(1, '#080b15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, COLS * S, ROWS * S);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      rr(x * S + 3, y * S + 3, S - 6, S - 6, 9);
      ctx.fillStyle = 'rgba(255,255,255,.025)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,200,114,.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

  // Preview beams (if a piece is being previewed), under the real ones.
  if (v.previewSegments) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.setLineDash([6, 8]);
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    for (const seg of v.previewSegments) {
      ctx.strokeStyle = color(seg.color);
      ctx.beginPath();
      ctx.moveTo(seg.x1 * S, seg.y1 * S);
      ctx.lineTo(seg.x2 * S, seg.y2 * S);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Beams
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const seg of v.segments) {
    const c = color(seg.color);
    ctx.strokeStyle = c;
    ctx.shadowColor = c;
    ctx.shadowBlur = 14 * glow;
    ctx.lineWidth = seg.color === 7 ? 4 : 3.5;
    ctx.globalAlpha = Math.min(1, 0.45 + 0.45 * glow);
    ctx.beginPath();
    ctx.moveTo(seg.x1 * S, seg.y1 * S);
    ctx.lineTo(seg.x2 * S, seg.y2 * S);
    ctx.stroke();
  }
  ctx.restore();

  const drawCell = (ch: string, x: number, y: number, placed: boolean) => {
    {
      const cx = x * S + S / 2;
      const cy = y * S + S / 2;

      if (ch === '#') {
        const g = ctx.createLinearGradient(0, y * S, 0, y * S + S);
        g.addColorStop(0, '#4a5373');
        g.addColorStop(1, '#252b42');
        rr(x * S + 5, y * S + 5, S - 10, S - 10, 8);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,.25)';
        ctx.beginPath();
        ctx.moveTo(x * S + 14, cy);
        ctx.lineTo(x * S + S - 14, cy);
        ctx.stroke();
      } else if (ch in SOURCE_DIR) {
        const d = SOURCE_DIR[ch]!;
        const R = 27 * (1 + 0.1 * Math.sin(t / 330 + x * 1.7 + y));
        const hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
        hg.addColorStop(0, 'rgba(255,255,255,.55)');
        hg.addColorStop(0.35, 'rgba(255,245,215,.18)');
        hg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, 7);
        ctx.fill();
        const star = (r: number, k: number) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.quadraticCurveTo(cx + r * k, cy - r * k, cx + r, cy);
          ctx.quadraticCurveTo(cx + r * k, cy + r * k, cx, cy + r);
          ctx.quadraticCurveTo(cx - r * k, cy + r * k, cx - r, cy);
          ctx.quadraticCurveTo(cx - r * k, cy - r * k, cx, cy - r);
          ctx.closePath();
        };
        ctx.save();
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#fff';
        star(R, 0.1);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.PI / 4);
        ctx.translate(-cx, -cy);
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        star(R * 0.55, 0.3);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#fff6d6';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, 7);
        ctx.fill();
        const dx = DX[d]!;
        const dy = DY[d]!;
        ctx.fillStyle = '#e8c872';
        ctx.beginPath();
        ctx.moveTo(cx + dx * 31, cy + dy * 31);
        ctx.lineTo(cx + dx * 25 - dy * 4.5, cy + dy * 25 + dx * 4.5);
        ctx.lineTo(cx + dx * 25 + dy * 4.5, cy + dy * 25 - dx * 4.5);
        ctx.closePath();
        ctx.fill();
      } else if (ch === '/' || ch === 'x' || ch === 'q' || ch === 'z') {
        const splitter = ch === 'q' || ch === 'z';
        const forward = ch === '/' || ch === 'q';
        rr(x * S + 8, y * S + 8, S - 16, S - 16, 9);
        ctx.fillStyle = splitter ? 'rgba(80,220,255,.10)' : 'rgba(122,108,255,.09)';
        ctx.fill();
        ctx.strokeStyle = placed ? '#e8c872' : splitter ? 'rgba(120,225,255,.75)' : 'rgba(165,155,255,.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const line = () => {
          ctx.beginPath();
          if (forward) {
            ctx.moveTo(cx - 18, cy + 18);
            ctx.lineTo(cx + 18, cy - 18);
          } else {
            ctx.moveTo(cx - 18, cy - 18);
            ctx.lineTo(cx + 18, cy + 18);
          }
        };
        ctx.save();
        ctx.lineCap = 'round';
        ctx.shadowColor = splitter ? '#7fe6ff' : '#9fb4ff';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = splitter ? '#bff2ff' : '#cfdaff';
        ctx.lineWidth = 6;
        if (splitter) ctx.setLineDash([7, 6]);
        line();
        ctx.stroke();
        ctx.restore();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = splitter ? 1.6 : 1.8;
        line();
        ctx.stroke();
      } else if (ch === 'k') {
        const hit = v.hitCrystals.has(`${x},${y}`);
        ctx.save();
        ctx.shadowColor = hit ? '#ff3b3b' : '#6a3cff';
        ctx.shadowBlur = hit ? 24 : 10;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 21);
        ctx.lineTo(cx + 16, cy);
        ctx.lineTo(cx, cy + 21);
        ctx.lineTo(cx - 16, cy);
        ctx.closePath();
        const kg = ctx.createLinearGradient(cx - 16, cy - 21, cx + 16, cy + 21);
        kg.addColorStop(0, hit ? '#ff7a7a' : '#3a2a66');
        kg.addColorStop(1, hit ? '#a01818' : '#120a26');
        ctx.fillStyle = kg;
        ctx.fill();
        ctx.strokeStyle = hit ? '#ffb0b0' : '#8a6cff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 21);
        ctx.lineTo(cx, cy + 21);
        ctx.moveTo(cx - 16, cy);
        ctx.lineTo(cx + 16, cy);
        ctx.stroke();
      } else if (ch === 'P') {
        const pg = ctx.createLinearGradient(cx - 22, cy - 22, cx + 22, cy + 20);
        pg.addColorStop(0, 'rgba(255,255,255,.6)');
        pg.addColorStop(1, 'rgba(120,170,255,.18)');
        ctx.beginPath();
        ctx.moveTo(cx, cy - 23);
        ctx.lineTo(cx + 23, cy + 19);
        ctx.lineTo(cx - 23, cy + 19);
        ctx.closePath();
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = placed ? '#e8c872' : '#d7e8ff';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 14);
        ctx.lineTo(cx - 10, cy + 10);
        ctx.stroke();
      } else if (ch in FILTER_MASK) {
        const c = color(FILTER_MASK[ch]!);
        rr(x * S + 10, y * S + 10, S - 20, S - 20, 10);
        ctx.globalAlpha = 0.38;
        ctx.fillStyle = c;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = placed ? '#e8c872' : c;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = HEAD_FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, cx, cy + 1);
      } else if (ch in TARGET_MASK) {
        const c = color(TARGET_MASK[ch]!);
        const on = v.lit.has(`${x},${y}`);
        const pulse = 1 + 0.07 * Math.sin(t / 280);
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, 7);
        ctx.fillStyle = '#0a0d18';
        ctx.fill();
        ctx.strokeStyle = c;
        ctx.lineWidth = 2.5;
        ctx.setLineDash(on ? [] : [3, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        if (on) {
          ctx.save();
          ctx.shadowColor = c;
          ctx.shadowBlur = 22;
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(cx, cy, 12 * pulse, 0, 7);
          ctx.fill();
          ctx.restore();
          ctx.globalAlpha = 0.35;
          ctx.strokeStyle = c;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 25 * pulse, 0, 7);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (!s.cb) {
          ctx.globalAlpha = 0.7;
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(cx, cy, 4, 0, 7);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (s.cb) {
          ctx.fillStyle = on ? '#0a0d18' : '#fff';
          ctx.font = HEAD_FONT;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ch.toUpperCase(), cx, cy + 1);
        }
      } else if (ch in v.doors) {
        const doorColour = v.doors[ch]!;
        const dc = color(TARGET_MASK[doorColour]!);
        const isOpen = !!v.open[ch];
        ctx.save();
        ctx.globalAlpha = isOpen ? 0.16 : 1;
        if (!isOpen) {
          ctx.shadowColor = dc;
          ctx.shadowBlur = 14;
        }
        const g = ctx.createLinearGradient(cx - 7, 0, cx + 7, 0);
        g.addColorStop(0, dc);
        g.addColorStop(0.5, '#fff');
        g.addColorStop(1, dc);
        rr(cx - 7, y * S + 3, 14, S - 6, 6);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
        if (s.cb && !isOpen) {
          ctx.fillStyle = '#0a0d18';
          ctx.font = '700 11px Cinzel,Georgia,serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(doorColour.toUpperCase(), cx, cy);
        }
      }
    }
  };

  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) drawCell(v.grid[y]![x]!, x, y, v.placed.has(`${x},${y}`));

  // Hint: pulsing outline on the cell to change, with a faint image of the piece.
  if (v.hint) {
    const { x, y, ch } = v.hint;
    const pulse = s.calm ? 1 : 0.65 + 0.35 * Math.sin(now / 220);
    ctx.save();
    ctx.globalAlpha = 0.4 * pulse;
    drawCell(ch, x, y, true);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#e8c872';
    ctx.shadowColor = '#e8c872';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = pulse;
    rr(x * S + 3, y * S + 3, S - 6, S - 6, 9);
    ctx.stroke();
    ctx.restore();
  }

  // Preview of the selected piece under the pointer.
  if (v.ghost) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    drawCell(v.ghost.ch, v.ghost.x, v.ghost.y, true);
    ctx.restore();
  }

  // Keyboard cursor.
  if (v.cursor) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    rr(v.cursor.x * S + 5, v.cursor.y * S + 5, S - 10, S - 10, 8);
    ctx.stroke();
    ctx.restore();
  }
}

/** Board cell under a client-space point, or null outside the board. */
export function cellFromPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor(((clientX - r.left) / r.width) * COLS);
  const y = Math.floor(((clientY - r.top) / r.height) * ROWS);
  return x < 0 || y < 0 || x >= COLS || y >= ROWS ? null : { x, y };
}
