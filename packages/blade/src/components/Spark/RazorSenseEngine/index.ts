// Not under the MIT License: everything in this folder is covered by packages/blade/LICENSE-RAY-RAZORSENSE.md
/**
 * The engine every Fresh RazorSense component draws with: Razorsensation's own renderer (freshEngine.ts, built by
 * scripts/razorsenseEngine/buildFreshEngine.js from scripts/razorsenseEngine/source), mounted on a component's box by FreshStage.
 */
export { FreshStage, measureScreen } from './FreshStage';
export type { CreateFreshEngine, FreshDriver } from './FreshStage';
// (the check alone: a hover that only asks imports './gpuCheck' itself, so FreshStage doesn't come with it)
export { freshFailures, whyCantAnimate } from './gpuCheck';
export type { FreshFailure } from './gpuCheck';
export { loadFreshEngine } from './loadFreshEngine';
export { runFreshStage } from './runFreshStage';
export { withRoom } from './withRoom';
export type {
  FreshBackgroundPlace,
  FreshBackgroundPlay,
  FreshDoc,
  FreshEngine,
  FreshExport,
  FreshKey,
  FreshLook,
  FreshPlayer,
  FreshStops,
  FreshSuccessPiece,
  FreshSwitches,
} from './types';
export { toHex } from './toHex';
