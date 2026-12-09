/**
 * Solver CLI.
 *   node tools/solve.ts                  report every level (solutions found, search size)
 *   node tools/solve.ts --fill           add a solution for levels that have none in solutions.json
 *   node tools/solve.ts --level 12 --count 20
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { solveLevel } from '../src/core/solver.ts';
import type { Level, SolutionStep } from '../src/core/level.ts';

const levelsPath = new URL('../src/data/levels.json', import.meta.url);
const solutionsPath = new URL('../src/data/solutions.json', import.meta.url);
const levels = JSON.parse(readFileSync(levelsPath, 'utf8')) as Level[];
const solutions = JSON.parse(readFileSync(solutionsPath, 'utf8')) as Record<string, SolutionStep[]>;

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const fill = args.includes('--fill');
const only = arg('--level') ? Number(arg('--level')) : undefined;
const count = Number(arg('--count') ?? 1);
const maxNodes = Number(arg('--nodes') ?? 200_000);

levels.forEach((level, i) => {
  const n = i + 1;
  if (only !== undefined && only !== n) return;
  if (fill && solutions[n]) return;
  const t0 = performance.now();
  const r = solveLevel(level, { maxSolutions: fill ? 1 : count, maxNodes });
  const ms = Math.round(performance.now() - t0);
  console.log(
    `L${n} ${level.name}: ${r.solutions.length}${r.exhausted ? '+' : ''} solução(ões), ${r.nodes} nós, ${ms} ms`,
  );
  if (fill && r.solutions[0]) solutions[n] = r.solutions[0];
});

if (fill) {
  const ordered = Object.keys(solutions)
    .map(Number)
    .sort((a, b) => a - b)
    .map((k) => `"${k}": ${JSON.stringify(solutions[k])}`);
  writeFileSync(solutionsPath, `{\n${ordered.join(',\n')}\n}\n`);
}
