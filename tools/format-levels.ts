import { listLevelIds, readLevel, writeLevel } from './level-files.ts';
for (const id of listLevelIds()) writeLevel(readLevel(id));

