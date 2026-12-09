import type { LevelData } from '../core/level.ts';
import type { Sfx } from '../audio/sfx.ts';
import type { Progress, Settings } from '../storage/save.ts';

export interface WorldDeps {
  levels: readonly LevelData[];
  progress: Progress;
  saveProgress(): void;
  sfx: Sfx;
  settings: Settings;
  settingsOpen(): boolean;
  onEnter(index: number): void;
}

export interface WorldApi {
  show(o?: { from?: number; walk?: number | null; celebrate?: boolean }): void;
  hide(): void;
  readonly gl: boolean;
  /** [static opaque vertices, static shadow vertices, resolution scale] */
  readonly stats: [number, number, number];
}

export function createWorld(deps: WorldDeps): WorldApi;
