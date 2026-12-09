/**
 * Level generator CLI.
 *
 *   node tools/generate.ts --spec specs/medium.json --seed 5000 --id novo-nivel --name "Novo nível"
 *   node tools/generate.ts --spec '{"src":2,"walls":3,"pm":2,"im":2,"targets":3,"mix":1}' --count 5
 *
 * --spec     JSON file or inline JSON (GenSpec, see src/core/generator.ts)
 * --seed     first seed to try (default 1)
 * --count    how many levels to generate (default 1); seeds continue after each hit
 * --id/--name/--info  metadata; with --write the level is saved to src/data/levels/<id>.json
 * --write    save the file (it is NOT added to campaign.json automatically)
 * --random N also report how many of N random boards win (lower = less guessable)
 */
import { existsSync, readFileSync } from 'node:fs';
import { generate, toLevelData, type GenSpec } from '../src/core/generator.ts';
import { guessability } from '../src/core/metrics.ts';
import { solveLevel } from '../src/core/solver.ts';
import { levelSchema } from '../src/data/schema.ts';
import { formatLevel, writeLevel } from './level-files.ts';

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const specArg = arg('--spec');
if (!specArg) {
  console.error(
    'uso: node tools/generate.ts --spec <arquivo.json | JSON> [--seed N] [--count N] [--write --id x --name y]',
  );
  process.exit(1);
}
const spec = JSON.parse(existsSync(specArg) ? readFileSync(specArg, 'utf8') : specArg) as GenSpec;
let seed = Number(arg('--seed') ?? 1);
const count = Number(arg('--count') ?? 1);
const randomTrials = Number(arg('--random') ?? 2000);

for (let i = 0; i < count; i++) {
  const g = generate(spec, seed);
  if (!g) {
    console.error(`nenhuma fase aceita a partir da semente ${seed}`);
    process.exit(2);
  }
  seed = g.seed;
  const id = arg('--id') ? `${arg('--id')}${count > 1 ? `-${i + 1}` : ''}` : `gerada-${g.seed}`;
  const level = toLevelData(g, id, arg('--name') ?? `Fase ${g.seed}`, arg('--info') ?? 'Fase gerada.');
  const parsed = levelSchema.safeParse(level);
  if (!parsed.success) throw new Error(parsed.error.message);
  const alt = solveLevel(level, { maxSolutions: 5, maxNodes: 50_000 });
  console.log(`# ${id} (semente ${g.seed})`);
  console.log(`  ao acaso: ${(guessability(level, randomTrials) * 100).toFixed(2)}% de ${randomTrials}`);
  console.log(`  soluções encontradas: ${alt.solutions.length}${alt.exhausted ? '+' : ''}`);
  if (args.includes('--write')) {
    writeLevel(level);
    console.log(`  gravada em src/data/levels/${id}.json (adicione ao campaign.json para jogar)`);
  } else console.log(formatLevel(level));
}
