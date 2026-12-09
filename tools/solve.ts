/**
 * Solver CLI.
 *   node tools/solve.ts                      report every campaign level
 *   node tools/solve.ts --level trio --count 20
 *   node tools/solve.ts --nodes 1000000      larger search budget
 */
import { solveLevel } from '../src/core/solver.ts';
import { readCampaign, readLevel } from './level-files.ts';

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const only = arg('--level');
const count = Number(arg('--count') ?? 1);
const maxNodes = Number(arg('--nodes') ?? 200_000);

readCampaign().forEach((id, i) => {
  if (only !== undefined && only !== id && only !== String(i + 1)) return;
  const level = readLevel(id);
  const t0 = performance.now();
  const r = solveLevel(level, { maxSolutions: count, maxNodes });
  const ms = Math.round(performance.now() - t0);
  console.log(
    `${String(i + 1).padStart(2)} ${id}: ${r.solutions.length}${r.exhausted ? '+' : ''} solução(ões), ${r.nodes} nós, ${ms} ms`,
  );
  if (only !== undefined) for (const s of r.solutions) console.log('   ', JSON.stringify(s));
});
