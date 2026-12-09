/**
 * Canvas 2D drawing of the puzzle board.
 *
 * Performance notes (this runs every frame, also on mid-range phones):
 * - no shadowBlur anywhere: glows are pre-rendered radial sprites, drawn with drawImage;
 * - background, cell tiles and walls are rendered once into an offscreen layer;
 * - beams are batched by colour (one path per colour and layer), not stroked per segment.
 */
import { COLS, DX, DY, FILTER_MASK, ROWS, SOURCE_DIR, TARGET_MASK } from '../core/constants.ts';
import type { Segment } from '../core/trace.ts';

/** Cell size in canvas units; the canvas is 1200x840 drawn at 2x scale. */
export const CELL = 60;
const SCALE = 2;
const W = COLS * CELL;
const H = ROWS * CELL;
const HEAD_FONT = '700 15px Cinzel,Georgia,serif';
const GOLD = '#e8c872';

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
  /** performance.now() of the moment the level was won, for the celebration. */
  wonAt?: number | null;
}

export interface DrawSettings {
  readonly calm: boolean;
  readonly glow: number;
  readonly cb: boolean;
}

const color = (mask: number) => BEAM_COLORS[mask] ?? '#ffffff';

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// ---------------------------------------------------------------- caches

type Canvas2D = HTMLCanvasElement | OffscreenCanvas;
function makeCanvas(w: number, h: number): Canvas2D {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const sprites = new Map<string, Canvas2D>();
/** Soft radial glow of a colour, `r` logical px in radius (rendered at 2x). */
function glowSprite(hex: string, r: number): Canvas2D {
  const key = `${hex}|${r}`;
  let c = sprites.get(key);
  if (c) return c;
  const size = Math.ceil(r * 2 * SCALE);
  c = makeCanvas(size, size);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const [R, G, B] = hexToRgb(hex);
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${R},${G},${B},1)`);
  grad.addColorStop(0.22, `rgba(${R},${G},${B},.5)`);
  grad.addColorStop(0.55, `rgba(${R},${G},${B},.14)`);
  grad.addColorStop(1, `rgba(${R},${G},${B},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  sprites.set(key, c);
  return c;
}

function glow(ctx: CanvasRenderingContext2D, hex: string, x: number, y: number, r: number, alpha: number) {
  if (alpha <= 0.01) return;
  const spr = glowSprite(hex, r);
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(spr as CanvasImageSource, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

let staticLayer: { key: string; canvas: Canvas2D } | null = null;

function rrPath(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Background, tiles and walls: they never change during a level. */
function getStaticLayer(grid: readonly (readonly string[])[]): Canvas2D {
  let key = '';
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) key += grid[y]![x] === '#' ? '1' : '0';
  if (staticLayer?.key === key) return staticLayer.canvas;
  const c = makeCanvas(W * SCALE, H * SCALE);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.scale(SCALE, SCALE);
  const S = CELL;

  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#111830');
  bg.addColorStop(1, '#070a14');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const v = g.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, 'rgba(70,90,180,.12)');
  v.addColorStop(1, 'rgba(0,0,0,.28)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);

  // Star dust (deterministic).
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(255,240,210,${0.04 + rnd() * 0.16})`;
    g.fillRect(rnd() * W, rnd() * H, 1, 1);
  }

  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      rrPath(g, x * S + 3, y * S + 3, S - 6, S - 6, 9);
      const tg = g.createLinearGradient(0, y * S, 0, y * S + S);
      tg.addColorStop(0, 'rgba(255,255,255,.045)');
      tg.addColorStop(1, 'rgba(255,255,255,.015)');
      g.fillStyle = tg;
      g.fill();
      g.strokeStyle = 'rgba(232,200,114,.075)';
      g.lineWidth = 1;
      g.stroke();
      if (grid[y]![x] === '#') drawWall(g, x, y);
    }
  staticLayer = { key, canvas: c };
  return c;
}

function drawWall(g: CanvasRenderingContext2D, x: number, y: number) {
  const S = CELL;
  const x0 = x * S + 4;
  const y0 = y * S + 4;
  const w = S - 8;
  const grad = g.createLinearGradient(x0, y0, x0 + w, y0 + w);
  grad.addColorStop(0, '#59628a');
  grad.addColorStop(1, '#232941');
  rrPath(g, x0, y0, w, w, 7);
  g.fillStyle = grad;
  g.fill();
  // Masonry: two courses of blocks, offset.
  g.save();
  g.clip();
  g.strokeStyle = 'rgba(10,12,24,.45)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(x0, y0 + w / 3);
  g.lineTo(x0 + w, y0 + w / 3);
  g.moveTo(x0, y0 + (2 * w) / 3);
  g.lineTo(x0 + w, y0 + (2 * w) / 3);
  for (const [fx, row] of [
    [0.5, 0],
    [0.25, 1],
    [0.75, 1],
    [0.5, 2],
  ] as const) {
    g.moveTo(x0 + w * fx, y0 + (row * w) / 3);
    g.lineTo(x0 + w * fx, y0 + ((row + 1) * w) / 3);
  }
  g.stroke();
  g.restore();
  // Bevel.
  g.lineWidth = 1.2;
  g.strokeStyle = 'rgba(255,255,255,.22)';
  g.beginPath();
  g.moveTo(x0 + 2, y0 + w - 6);
  g.lineTo(x0 + 2, y0 + 2);
  g.lineTo(x0 + w - 6, y0 + 2);
  g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.45)';
  g.beginPath();
  g.moveTo(x0 + w - 1, y0 + 6);
  g.lineTo(x0 + w - 1, y0 + w - 1);
  g.lineTo(x0 + 6, y0 + w - 1);
  g.stroke();
}

/** When each target became lit, for the lighting-up burst. */
const litSince = new Map<string, number>();

// ---------------------------------------------------------------- main

export function drawBoard(ctx: CanvasRenderingContext2D, v: BoardView, s: DrawSettings, now: number): void {
  const S = CELL;
  const calm = s.calm;
  const t = calm ? 0 : now;
  const gl = s.glow / 100;
  const rr = (x: number, y: number, w: number, h: number, r: number) => rrPath(ctx, x, y, w, h, r);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(getStaticLayer(v.grid) as CanvasImageSource, 0, 0);
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

  for (const k of litSince.keys()) if (!v.lit.has(k)) litSince.delete(k);
  for (const k of v.lit) if (!litSince.has(k)) litSince.set(k, now);

  // ------------------------------------------------ beams
  const strokeBeams = (segs: readonly Segment[], preview: boolean) => {
    const byColor = new Map<number, Segment[]>();
    for (const seg of segs) {
      const a = byColor.get(seg.color);
      if (a) a.push(seg);
      else byColor.set(seg.color, [seg]);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (preview) ctx.setLineDash([6, 8]);
    const layers: [number, number][] = preview
      ? [[2, 0.45]]
      : [
          [18, 0.13 * gl],
          [9, 0.3 * gl],
          [3.2, 0.95],
        ];
    for (const [mask, list] of byColor) {
      const c = color(mask);
      ctx.beginPath();
      for (const seg of list) {
        ctx.moveTo(seg.x1 * S, seg.y1 * S);
        ctx.lineTo(seg.x2 * S, seg.y2 * S);
      }
      ctx.strokeStyle = c;
      for (const [w, a] of layers) {
        ctx.lineWidth = w * (mask === 7 ? 1.1 : 1);
        ctx.globalAlpha = Math.min(1, a);
        ctx.stroke();
      }
      if (!preview) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = 0.55;
        ctx.stroke();
      }
    }
    ctx.restore();
  };
  if (v.previewSegments) strokeBeams(v.previewSegments, true);
  strokeBeams(v.segments, false);

  // Photons flowing along the beams.
  if (!calm) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const spacing = 30;
    const phase = ((t / 1000) * 110) % spacing;
    for (const seg of v.segments) {
      const dx = (seg.x2 - seg.x1) * S;
      const dy = (seg.y2 - seg.y1) * S;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const spr = glowSprite(color(seg.color), 5);
      ctx.globalAlpha = 0.85;
      for (let d = phase; d < len; d += spacing) {
        const k = d / len;
        ctx.drawImage(spr as CanvasImageSource, seg.x1 * S + dx * k - 5, seg.y1 * S + dy * k - 5, 10, 10);
      }
    }
    ctx.restore();
  }

  // ------------------------------------------------ pieces
  const drawCell = (ch: string, x: number, y: number, placed: boolean) => {
    const cx = x * S + S / 2;
    const cy = y * S + S / 2;

    if (ch in SOURCE_DIR) {
      const d = SOURCE_DIR[ch]!;
      const pulse = 1 + 0.08 * Math.sin(t / 330 + x * 1.7 + y);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, '#fff3d0', cx, cy, 34 * pulse, 0.55 + 0.25 * gl);
      // Slowly turning rays.
      ctx.translate(cx, cy);
      ctx.rotate(t / 5000);
      ctx.strokeStyle = 'rgba(255,240,200,.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r2 = i % 2 ? 19 : 27;
        ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      }
      ctx.stroke();
      ctx.restore();
      const star = (r: number, k: number) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.quadraticCurveTo(cx + r * k, cy - r * k, cx + r, cy);
        ctx.quadraticCurveTo(cx + r * k, cy + r * k, cx, cy + r);
        ctx.quadraticCurveTo(cx - r * k, cy + r * k, cx - r, cy);
        ctx.quadraticCurveTo(cx - r * k, cy - r * k, cx, cy - r);
        ctx.closePath();
      };
      ctx.fillStyle = '#ffffff';
      star(22 * pulse, 0.1);
      ctx.fill();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.translate(-cx, -cy);
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      star(12 * pulse, 0.3);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fff6d6';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.4, 0, 7);
      ctx.fill();
      const dx = DX[d]!;
      const dy = DY[d]!;
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(cx + dx * 29, cy + dy * 29);
      ctx.lineTo(cx + dx * 22 - dy * 5, cy + dy * 22 + dx * 5);
      ctx.lineTo(cx + dx * 22 + dy * 5, cy + dy * 22 - dx * 5);
      ctx.closePath();
      ctx.fill();
    } else if (ch === '/' || ch === 'x' || ch === 'q' || ch === 'z') {
      const splitter = ch === 'q' || ch === 'z';
      const forward = ch === '/' || ch === 'q';
      // Base plate.
      rr(x * S + 7, y * S + 7, S - 14, S - 14, 9);
      const pg = ctx.createLinearGradient(0, y * S + 7, 0, y * S + S - 7);
      pg.addColorStop(0, splitter ? 'rgba(40,80,110,.55)' : 'rgba(46,44,96,.55)');
      pg.addColorStop(1, 'rgba(14,16,34,.7)');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = placed ? GOLD : splitter ? 'rgba(120,225,255,.7)' : 'rgba(165,155,255,.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, splitter ? '#7fe6ff' : '#9fb4ff', cx, cy, 24, 0.22);
      ctx.restore();
      const a = forward ? [cx - 17, cy + 17, cx + 17, cy - 17] : [cx - 17, cy - 17, cx + 17, cy + 17];
      const bar = () => {
        ctx.beginPath();
        ctx.moveTo(a[0]!, a[1]!);
        ctx.lineTo(a[2]!, a[3]!);
      };
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,.45)';
      ctx.lineWidth = 9;
      bar();
      ctx.stroke();
      if (splitter) {
        ctx.strokeStyle = 'rgba(150,235,255,.55)';
        ctx.lineWidth = 6.5;
        bar();
        ctx.stroke();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        bar();
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Silvered glass: light across the bar, dark at the edges.
        const mg = ctx.createLinearGradient(cx - 5, cy - 5, cx + 5, cy + 5);
        mg.addColorStop(0, '#7f8fd0');
        mg.addColorStop(0.5, '#ffffff');
        mg.addColorStop(1, '#5d6daa');
        ctx.strokeStyle = mg;
        ctx.lineWidth = 6.5;
        bar();
        ctx.stroke();
      }
      ctx.fillStyle = placed ? GOLD : '#c9d2ff';
      for (const [px, py] of [
        [a[0]!, a[1]!],
        [a[2]!, a[3]!],
      ] as const) {
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, 7);
        ctx.fill();
      }
    } else if (ch === 'k') {
      const hit = v.hitCrystals.has(`${x},${y}`);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, hit ? '#ff3b3b' : '#6a3cff', cx, cy, hit ? 36 : 26, hit ? 0.9 : 0.35);
      ctx.restore();
      const top = [cx, cy - 22];
      const right = [cx + 16, cy - 2];
      const bottom = [cx, cy + 22];
      const left = [cx - 16, cy - 2];
      const mid = [cx, cy - 2];
      const facet = (p: number[][], c: string) => {
        ctx.beginPath();
        ctx.moveTo(p[0]![0]!, p[0]![1]!);
        for (const q of p.slice(1)) ctx.lineTo(q[0]!, q[1]!);
        ctx.closePath();
        ctx.fillStyle = c;
        ctx.fill();
      };
      facet([top, right, mid], hit ? '#ff9a9a' : '#5b44a8');
      facet([top, mid, left], hit ? '#ff7070' : '#43317f');
      facet([left, mid, bottom], hit ? '#b01c1c' : '#21164a');
      facet([mid, right, bottom], hit ? '#d43030' : '#2f2163');
      ctx.strokeStyle = hit ? '#ffd0d0' : '#9a80ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(top[0]!, top[1]!);
      ctx.lineTo(right[0]!, right[1]!);
      ctx.lineTo(bottom[0]!, bottom[1]!);
      ctx.lineTo(left[0]!, left[1]!);
      ctx.closePath();
      ctx.stroke();
      if (hit) {
        ctx.strokeStyle = 'rgba(255,240,240,.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy - 12);
        ctx.lineTo(cx + 2, cy - 3);
        ctx.lineTo(cx - 3, cy + 6);
        ctx.lineTo(cx + 3, cy + 14);
        ctx.stroke();
      }
    } else if (ch === 'P') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, '#bcd6ff', cx, cy + 2, 26, 0.22);
      ctx.restore();
      const pg = ctx.createLinearGradient(cx - 22, cy - 22, cx + 22, cy + 20);
      pg.addColorStop(0, 'rgba(255,255,255,.62)');
      pg.addColorStop(0.55, 'rgba(170,200,255,.25)');
      pg.addColorStop(1, 'rgba(120,150,255,.12)');
      ctx.beginPath();
      ctx.moveTo(cx, cy - 23);
      ctx.lineTo(cx + 23, cy + 19);
      ctx.lineTo(cx - 23, cy + 19);
      ctx.closePath();
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = placed ? GOLD : '#e3eeff';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      // Inner reflection and a small spectrum along the base.
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 1, cy - 14);
      ctx.lineTo(cx - 11, cy + 9);
      ctx.stroke();
      const spec = ['#ff4d4d', '#ffe14d', '#4dff88', '#4da6ff', '#a86bff'];
      spec.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(cx - 12 + i * 5, cy + 14, 4.4, 2.2);
      });
      ctx.globalAlpha = 1;
    } else if (ch in FILTER_MASK) {
      const c = color(FILTER_MASK[ch]!);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, c, cx, cy, 26, 0.25);
      ctx.restore();
      rr(x * S + 10, y * S + 10, S - 20, S - 20, 10);
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = c;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = placed ? GOLD : c;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Glass sheen.
      ctx.save();
      rr(x * S + 12, y * S + 12, S - 24, (S - 24) / 2, 8);
      const sh = ctx.createLinearGradient(0, y * S + 12, 0, cy);
      sh.addColorStop(0, 'rgba(255,255,255,.32)');
      sh.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sh;
      ctx.fill();
      ctx.restore();
      ctx.font = HEAD_FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(8,10,20,.65)';
      ctx.strokeText(ch, cx, cy + 1);
      ctx.fillStyle = '#fff';
      ctx.fillText(ch, cx, cy + 1);
    } else if (ch in TARGET_MASK) {
      const c = color(TARGET_MASK[ch]!);
      const key = `${x},${y}`;
      const on = v.lit.has(key);
      const pulse = 1 + 0.07 * Math.sin(t / 280);
      if (on) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, c, cx, cy, 44 * pulse, 0.55 + 0.35 * gl);
        ctx.restore();
      }
      // Socket.
      const sg = ctx.createRadialGradient(cx, cy - 4, 2, cx, cy, 21);
      sg.addColorStop(0, '#1b2140');
      sg.addColorStop(1, '#070912');
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, 7);
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = c;
      ctx.lineWidth = 2.5;
      ctx.setLineDash(on ? [] : [3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (on) {
        const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 13 * pulse);
        core.addColorStop(0, '#ffffff');
        core.addColorStop(0.45, c);
        core.addColorStop(1, c);
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(cx, cy, 12 * pulse, 0, 7);
        ctx.fill();
        // Turning tick marks.
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t / 1400);
        ctx.strokeStyle = c;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
          ctx.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
        }
        ctx.stroke();
        ctx.restore();
        // Burst when it lights up.
        const since = now - (litSince.get(key) ?? -1e9);
        if (!calm && since < 700) {
          const k = since / 700;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = c;
          ctx.globalAlpha = (1 - k) * 0.9;
          ctx.lineWidth = 3 * (1 - k) + 0.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 20 + 26 * k, 0, 7);
          ctx.stroke();
          ctx.restore();
        }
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
      if (isOpen) {
        ctx.strokeStyle = dc;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        rr(cx - 9, y * S + 4, 18, S - 8, 6);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      } else {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, dc, cx, cy, 30, 0.45);
        ctx.restore();
        const g = ctx.createLinearGradient(cx - 8, 0, cx + 8, 0);
        g.addColorStop(0, dc);
        g.addColorStop(0.5, '#ffffff');
        g.addColorStop(1, dc);
        rr(cx - 8, y * S + 3, 16, S - 6, 6);
        ctx.fillStyle = g;
        ctx.fill();
        // Energy flowing through the door.
        ctx.save();
        rr(cx - 8, y * S + 3, 16, S - 6, 6);
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,.45)';
        const off = ((t / 1000) * 30) % 12;
        for (let yy = y * S - 12 + off; yy < y * S + S; yy += 12) ctx.fillRect(cx - 8, yy, 16, 2);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.lineWidth = 1;
        rr(cx - 8, y * S + 3, 16, S - 6, 6);
        ctx.stroke();
        if (s.cb) {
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
    for (let x = 0; x < COLS; x++) {
      const ch = v.grid[y]![x]!;
      if (ch !== '.' && ch !== '#') drawCell(ch, x, y, v.placed.has(`${x},${y}`));
    }

  // ------------------------------------------------ overlays
  if (v.hint) {
    const { x, y, ch } = v.hint;
    const pulse = calm ? 1 : 0.65 + 0.35 * Math.sin(now / 220);
    ctx.save();
    ctx.globalAlpha = 0.4 * pulse;
    drawCell(ch, x, y, true);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, GOLD, x * S + S / 2, y * S + S / 2, 36, 0.5 * pulse);
    ctx.restore();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = pulse;
    rr(x * S + 3, y * S + 3, S - 6, S - 6, 9);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (v.ghost) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    drawCell(v.ghost.ch, v.ghost.x, v.ghost.y, true);
    ctx.restore();
  }

  if (v.cursor) {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    rr(v.cursor.x * S + 5, v.cursor.y * S + 5, S - 10, S - 10, 8);
    ctx.stroke();
    ctx.restore();
  }

  // Victory: a sweep of light across the board.
  if (v.wonAt != null && !calm) {
    const e = (now - v.wonAt) / 1300;
    if (e >= 0 && e < 1) {
      const x = -200 + (W + 400) * e;
      const g = ctx.createLinearGradient(x - 160, 0, x + 160, H);
      g.addColorStop(0, 'rgba(255,240,200,0)');
      g.addColorStop(0.5, `rgba(255,240,200,${0.28 * (1 - e * 0.5)})`);
      g.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}

/** Board cell under a client-space point, or null outside the board. */
export function cellFromPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor(((clientX - r.left) / r.width) * COLS);
  const y = Math.floor(((clientY - r.top) / r.height) * ROWS);
  return x < 0 || y < 0 || x >= COLS || y >= ROWS ? null : { x, y };
}
