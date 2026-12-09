/**
 * Level curation: generate many candidates for one spec and rank them by quality.
 *   node tools/curate.ts --spec '{"src":1,"walls":2,"im":2,"targets":1}' --seed 1000 --count 30 --top 4 --par 3-6
 * Ranking: proven unique solution first, then a par inside --par, then the lowest random-win rate.
 * Prints each pick with its grid, inventory, doors, solution and metrics as JSON (for tools/campaign.ts).
 */
import { generate, toLevelData, type GenSpec } from '../src/core/generator.ts';
import { measure } from '../src/core/metrics.ts';

const args = process.argv.slice(2);
const arg = (n: string) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : undefined;
};
const spec = JSON.parse(arg('--spec') ?? '{}') as GenSpec;
let seed = Number(arg('--seed') ?? 1);
const count = Number(arg('--count') ?? 30);
const top = Number(arg('--top') ?? 4);
const [parLo, parHi] = (arg('--par') ?? '1-99').split('-').map(Number) as [number, number];

const found = [];
for (let i = 0; i < count; i++) {
  const g = generate(spec, seed, { maxAttempts: 20_000 });
  if (!g) break;
  seed = g.seed;
  const lv = toLevelData(g, `c${g.seed}`, '-', '-');
  const m = measure(lv);
  const score =
    (m.proven && m.solutions === 1 ? 0 : m.solutions === 1 ? 1000 : 2000 + m.solutions * 100) +
    (m.par >= parLo && m.par <= parHi ? 0 : 500) +
    m.guessPerMille;
  found.push({ lv, m, score });
}
found.sort((a, b) => a.score - b.score);
for (const { lv, m } of found.slice(0, top)) {
  console.log(
    `\n# seed ${lv.origin!.seed}  par ${m.par}  pieces ${m.pieces}  solutions ${m.solutions}${m.proven ? '' : '+'}  guess ${m.guessPerMille}‰  ${m.mechanics.join(',')}`,
  );
  lv.grid.forEach((r, y) => console.log(`  ${y} ${r}`));
  console.log(`  inv ${JSON.stringify(lv.inv ?? {})} doors ${JSON.stringify(lv.doors ?? {})}`);
  console.log(`  sol ${JSON.stringify(lv.solution)}`);
}
console.log(`\n${found.length} candidatas avaliadas`);
