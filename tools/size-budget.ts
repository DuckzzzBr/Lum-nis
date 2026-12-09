/**
 * Fails when the first-load payload (HTML + JS + CSS + logo, gzipped) grows past the budget.
 * Fonts are excluded (cached, loaded with font-display: swap). Run after `npm run build`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 120;
const dist = 'dist';
const files: string[] = [];
const walk = (dir: string) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(html|js|css|svg)$/.test(f) && !f.endsWith('.map')) files.push(p);
  }
};
walk(dist);
let total = 0;
for (const f of files) {
  const kb = gzipSync(readFileSync(f)).length / 1024;
  total += kb;
  console.log(`${kb.toFixed(1).padStart(7)} KB  ${f}`);
}
console.log(`${total.toFixed(1).padStart(7)} KB  total (orçamento ${BUDGET_KB} KB)`);
if (total > BUDGET_KB) {
  console.error('Orçamento de tamanho excedido.');
  process.exit(1);
}
