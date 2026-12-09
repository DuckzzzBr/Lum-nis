import type { LevelData } from '../core/level.ts';
import campaign from './campaign.json';

const files = import.meta.glob<LevelData>('./levels/*.json', { eager: true, import: 'default' });

/** Campaign levels in play order (order lives in campaign.json, content in levels/<id>.json). */
export const levels: readonly LevelData[] = campaign.levels.map((id) => {
  const level = files[`./levels/${id}.json`];
  if (!level) throw new Error(`campaign.json lists "${id}" but src/data/levels/${id}.json is missing`);
  return level;
});
