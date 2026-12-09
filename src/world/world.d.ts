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
  /** Renderer counters: vertices per layer, render scale (0.5-1), smoothed frame time and JS time per frame (ms). */
  readonly stats: {
    staticVerts: number;
    nodeVerts: number;
    dynVerts: number;
    quality: number;
    frameMs: number;
    cpuMs: number;
  };
}

export function createWorld(deps: WorldDeps): WorldApi;
