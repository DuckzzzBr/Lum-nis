/** Node-side loading of level files (tools cannot use Vite's import.meta.glob). */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import type { LevelData } from '../src/core/level.ts';

const dataDir = new URL('../src/data/', import.meta.url);
const levelsDir = new URL('levels/', dataDir);

export const levelPath = (id: string) => new URL(`${id}.json`, levelsDir);

export function readCampaign(): string[] {
  return (JSON.parse(readFileSync(new URL('campaign.json', dataDir), 'utf8')) as { levels: string[] }).levels;
}

export function readLevel(id: string): LevelData {
  return JSON.parse(readFileSync(levelPath(id), 'utf8')) as LevelData;
}

export function listLevelIds(): string[] {
  return readdirSync(levelsDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5));
}

/** Write a level with grid rows and solution steps one per line, for readable diffs. */
export function formatLevel(level: LevelData): string {
  const lines = (arr: readonly unknown[]) =>
    `[\n${arr.map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]`;
  const parts: string[] = [];
  for (const [k, v] of Object.entries(level)) {
    if (v === undefined) continue;
    let body: string;
    if (k === 'grid' || k === 'solution' || k === 'hints') body = lines(v as unknown[]);
    else if (k === 'origin') {
      const o = v as LevelData['origin'] & object;
      body = `{\n    "tool": ${JSON.stringify(o.tool)},\n    "seed": ${o.seed},\n    "spec": ${JSON.stringify(o.spec)}\n  }`;
    } else body = JSON.stringify(v);
    parts.push(`  ${JSON.stringify(k)}: ${body}`);
  }
  return `{\n${parts.join(',\n')}\n}\n`;
}

export function writeLevel(level: LevelData): void {
  writeFileSync(levelPath(level.id), formatLevel(level));
}
