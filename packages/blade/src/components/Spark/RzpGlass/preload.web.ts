import type { RzpGlassPreset } from './presets';
import { loadFreshEngine } from '../RazorSenseEngine/loadFreshEngine';

/** each preset's comps (and its states' code), as its piece loads them */
const loadComps: Record<Exclude<RzpGlassPreset, 'rippleWave'>, () => Promise<unknown>> = {
  default: () => import('../RazorSenseBackground/comps'),
  // (its box decides at mount: the thinking glow's, in the thinking band it's made for)
  zoomed: () =>
    Promise.all([import('../RazorSenseChat/comps'), import('../RazorSenseChat/chatStates')]),
  bottomWave: () =>
    Promise.all([import('../RazorSenseChat/comps'), import('../RazorSenseChat/chatStates')]),
  circleSlideUp: () => import('../RazorSenseSuccess/comps'),
};

/**
 * Preloads what `RazorSense` needs for a preset, so it starts drawing as soon as it mounts. A preset drawn with RazorSense 2.0
 * loads its engine and the preset's comps, nothing from the CDN: `zoomed` the thinking glow's (what it draws in a thinking band;
 * in a bigger box it loads the background's as it mounts), `bottomWave` the bottom wave's, `circleSlideUp` the success orb's, the
 * rest the background's. `rippleWave` loads Ray's director, the engine and his Dash film (with reduced motion, only its still).
 *
 * @param preset - The preset to preload for
 * @param assetsPath - Kept for compatibility: nothing is loaded from it any more
 * @param colorScheme - Kept for compatibility: `rippleWave` draws light and dark from the same film
 * @returns A promise that resolves once it's loaded
 *
 * @example
 * ```tsx
 * await preloadRazorSenseAssets('circleSlideUp');
 * // now it starts at once
 * <RazorSense preset="circleSlideUp" />
 * ```
 */
const preloadRazorSenseAssets = async (
  preset: RzpGlassPreset = 'default',
  assetsPath?: string,
  colorScheme: 'light' | 'dark' = 'light',
): Promise<void> => {
  if (preset === 'rippleWave') {
    const { preloadRippleWave } = await import('./rippleWave');
    await preloadRippleWave(colorScheme, assetsPath);
    return;
  }
  await Promise.all([loadFreshEngine(), loadComps[preset]()]);
};

export { preloadRazorSenseAssets };
