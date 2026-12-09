/**
 * Rebuilds the letters of src/assets/logo.svg from Cinzel Bold (SIL OFL 1.1) outlines.
 *   node tools/logo.ts
 * Each letter keeps the position, height and colour of the original composition; only the
 * <g id="L"> group is replaced, the beam, halo and sparkles stay as they are.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import opentype from 'opentype.js';

const FONT = 'node_modules/@fontsource/cinzel/files/cinzel-latin-700-normal.woff';
const LOGO = 'src/assets/logo.svg';

/** Letter, centre x, colour (from the original layout). */
const LETTERS: [string, number, string][] = [
  ['L', 278, '#ff3b3b'],
  ['U', 402, '#ff9a1f'],
  ['M', 561, '#ffe14d'],
  ['Í', 692, '#3ddc84'],
  ['N', 814, '#3ea6ff'],
  ['I', 942, '#6a5cff'],
  ['S', 1040, '#b45cff'],
];
const BASELINE = 223;
const CAP_HEIGHT = 100;

const buf = readFileSync(FONT);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const capBox = font.charToGlyph('H').getBoundingBox();
const size = (CAP_HEIGHT / (capBox.y2 - capBox.y1)) * font.unitsPerEm;

const paths = LETTERS.map(([ch, cx, color]) => {
  const glyph = font.charToGlyph(ch);
  const box = glyph.getPath(0, 0, size).getBoundingBox();
  const x = cx - (box.x1 + box.x2) / 2;
  const d = glyph.getPath(x, BASELINE, size).toPathData(2);
  return `<path d="${d}" fill="${color}"/>`;
});

const svg = readFileSync(LOGO, 'utf8');
const out = svg.replace(/<g id="L">[\s\S]*?<\/g>/, `<g id="L">${paths.join('')}</g>`);
if (out === svg) throw new Error('letter group <g id="L"> not found');
writeFileSync(LOGO, out);
console.log(`${LOGO}: ${LETTERS.length} letras em Cinzel Bold, ${Math.round(size)} px`);
