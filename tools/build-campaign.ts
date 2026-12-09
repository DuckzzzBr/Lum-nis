/**
 * Builds the campaign from tools/campaign-plan.ts.
 *   node tools/build-campaign.ts [--only id,id] [--write]
 * For each slot: generate `count` candidates from its seed, measure them, keep the best
 * (proven unique solution, par inside the slot's range, lowest random-win rate).
 * Without --write it only prints the report; with --write it writes the level files
 * (keeping any name/info/hints already in level-texts) and campaign.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { generate, toLevelData } from '../src/core/generator.ts';
import type { LevelData } from '../src/core/level.ts';
import { measure, type LevelMetrics } from '../src/core/metrics.ts';
import { PLAN } from './campaign-plan.ts';
import { levelPath, writeLevel } from './level-files.ts';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1]!.split(',') : null;
const write = args.includes('--write');

const report: string[] = [];
for (const slot of PLAN) {
  if (only && !only.includes(slot.id)) continue;
  let seed = slot.seed;
  let best: { lv: LevelData; m: LevelMetrics; score: number } | null = null;
  if (slot.fixed) {
    const lv: LevelData = { id: slot.id, name: slot.id, info: slot.focus, ...slot.fixed };
    best = { lv, m: measure(lv, { nodes: 25_000, trials: 1500 }), score: 0 };
  }
  for (let i = 0; i < (slot.fixed ? 0 : (slot.count ?? 30)); i++) {
    const g = generate(slot.spec, seed, { maxAttempts: 30_000 });
    if (!g) break;
    seed = g.seed;
    const lv = toLevelData(g, slot.id, slot.id, slot.focus);
    const m = measure(lv, { nodes: 25_000, trials: 1500 });
    const [lo, hi] = slot.par;
    const score =
      (m.proven && m.solutions === 1 ? 0 : m.solutions === 1 ? 600 : 1500 + m.solutions * 100) +
      (m.par < lo ? (lo - m.par) * 250 : m.par > hi ? (m.par - hi) * 250 : 0) +
      m.guessPerMille * 2;
    if (!best || score < best.score) best = { lv, m, score };
  }
  if (!best) {
    report.push(`!! ${slot.id}: no level generated`);
    continue;
  }
  const { lv, m } = best;
  report.push(
    `${slot.id.padEnd(18)} par ${String(m.par).padStart(2)} (${slot.par.join('-')})  pieces ${String(m.pieces).padStart(2)}  ` +
      `sol ${m.solutions}${m.proven ? ' ' : '+'}  guess ${String(m.guessPerMille).padStart(3)}‰  seed ${lv.origin?.seed ?? 'à mão'}  ${m.mechanics.join(',')}`,
  );
  console.log(`\n# ${slot.id} — ${slot.focus}`);
  lv.grid.forEach((r, y) => console.log(`  ${y} ${r}`));
  console.log(
    `  inv ${JSON.stringify(lv.inv ?? {})} doors ${JSON.stringify(lv.doors ?? {})} sol ${JSON.stringify(lv.solution)}`,
  );
  if (write) {
    const old = existsSync(levelPath(slot.id))
      ? (JSON.parse(readFileSync(levelPath(slot.id), 'utf8')) as LevelData)
      : null;
    writeLevel({
      id: slot.id,
      name: old?.name ?? slot.id,
      info: old?.info ?? slot.focus,
      world: slot.world,
      grid: lv.grid,
      ...(lv.inv ? { inv: lv.inv } : {}),
      ...(lv.doors ? { doors: lv.doors } : {}),
      solution: lv.solution,
      ...(old?.hints ? { hints: old.hints } : {}),
      ...(lv.origin ? { origin: lv.origin } : {}),
    });
  }
}
console.log('\n' + report.join('\n'));
if (write && !only) {
  writeFileSync('src/data/campaign.json', JSON.stringify({ levels: PLAN.map((s) => s.id) }, null, 2) + '\n');
  console.log('campaign.json atualizado');
}
