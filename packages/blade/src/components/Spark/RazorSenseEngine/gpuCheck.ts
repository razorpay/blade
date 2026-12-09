// Whether anything can animate on this page, on its own: a hover that only asks (the Ray hover, before it downloads anything)
// imports this, not FreshStage, so it doesn't download FreshStage with it (the PR review: they shared a chunk, ~6 KB gzipped)
import { POTATO_TIER_PATTERNS } from '../RzpGlass/gpuPatterns';

/**
 * why a stage can't animate: no usable WebGL2, frames too slow, a GPU context the browser took back and didn't return, or a first
 * frame that never came
 */
type FreshFailure = 'webgl2' | 'slow' | 'lost' | 'stalled';

/** each failure in words, for a component's onError */
const freshFailures: Record<FreshFailure, string> = {
  webgl2: 'WebGL2 is unavailable, or the GPU draws only on the CPU',
  slow: 'its frames are too slow on this device',
  lost: 'the browser took its GPU context back (too many on the page) and did not return it',
  stalled: 'it drew nothing in its first 45 s on screen (its GPU never got going)',
};

/** the GPU's names, as the WebGL2 check read them (null where the browser hides them) */
let gpuNames: { renderer: string | null; vendor: string | null } = { renderer: null, vendor: null };
/** the GPU's names the WebGL2 check read */
const readGpuNames = (): { renderer: string | null; vendor: string | null } => gpuNames;

let isSlow = false;
/**
 * A stage on this page drew nothing in its first frames on screen (FreshStage's FIRST_DRAW_MS): its GPU is stuck (compiling, on
 * Direct3D). Every stage after it shows its still at once, rather than giving that GPU more to compile (and each a blank box while
 * it waits).
 */
let isStalled = false;
/** an animation on this page was too slow (FreshStage): every one after it shows its still, till the page reloads */
const markSlow = (): void => {
  isSlow = true;
};
/** a stage on this page never drew (FreshStage) */
const markStalled = (): void => {
  isStalled = true;
};
/** whether an animation on this page was too slow */
const wasSlow = (): boolean => isSlow;

let usableGpu: boolean | null = null;

/**
 * Whether this machine draws WebGL2 on a GPU (checked once): not where the browser flags a major performance caveat or names
 * a software renderer (some remote desktops, VMs, graphics acceleration turned off). There the engine would hold the page up,
 * so the components show as they do without WebGL2.
 */
const hasUsableGpu = (): boolean => {
  if (usableGpu !== null) return usableGpu;
  usableGpu = false;
  try {
    const gl = document
      .createElement('canvas')
      .getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (gl) {
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = info
        ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? '').toLowerCase()
        : '';
      // the renderers that draw on the CPU, as RazorSense's PerformanceManager lists them (one list for both)
      usableGpu = !POTATO_TIER_PATTERNS.some((pattern) => pattern.test(renderer));
      // (its names, for the page's starting step: deviceLevel.ts, with the engine)
      gpuNames = {
        renderer: info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? '') || null : null,
        vendor: info ? String(gl.getParameter(info.UNMASKED_VENDOR_WEBGL) ?? '') || null : null,
      };
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    usableGpu = false;
  }
  return usableGpu;
};

/**
 * Why nothing could animate here, known before anything is loaded: no usable WebGL2 (or a GPU that draws only on the CPU), or an
 * animation on this page was already too slow, or never drew. Null when it can try.
 */
const whyCantAnimate = (): FreshFailure | null => {
  if (!hasUsableGpu()) return 'webgl2';
  if (isSlow) return 'slow';
  if (isStalled) return 'stalled';
  return null;
};

export { freshFailures, markSlow, markStalled, readGpuNames, wasSlow, whyCantAnimate };
export type { FreshFailure };
