import type { RzpGlassPreset } from './presets';
import type { ColorSchemeNames } from '~tokens/theme';
import { loadFreshEngine } from '../RazorSenseEngine/loadFreshEngine';
import { loadBackgroundComp } from '../RazorSenseBackground/comps';
import { loadChatComp } from '../RazorSenseChat/comps';
import { loadSuccessComp } from '../RazorSenseSuccess/comps';

/** the chat's comp and its states' code, as RazorSenseChat loads them */
const loadChat = (colorScheme: ColorSchemeNames): Promise<unknown> =>
  Promise.all([loadChatComp(colorScheme), import('../RazorSenseChat/chatStates')]);

/** each preset's comp in a color scheme (and its states' code), as its piece loads them */
const loadComps: Record<
  Exclude<RzpGlassPreset, 'rippleWave'>,
  (colorScheme: ColorSchemeNames) => Promise<unknown>
> = {
  default: loadBackgroundComp,
  // (its box decides at mount: the thinking glow's, in the thinking band it's made for)
  zoomed: loadChat,
  bottomWave: loadChat,
  circleSlideUp: loadSuccessComp,
};

/**
 * Preloads what `RazorSense` needs for a preset, so it starts drawing as soon as it mounts. A preset drawn with RazorSense 2.0
 * loads its engine and the preset's comps, nothing from the CDN: `zoomed` the thinking glow's (what it draws in a thinking band;
 * in a bigger box it loads the background's as it mounts), `bottomWave` the bottom wave's, `circleSlideUp` the success orb's, the
 * rest the background's. `rippleWave` loads Ray's director, the engine and his Dash film (with reduced motion, only its still in the color scheme).
 *
 * @param preset - The preset to preload for
 * @param assetsPath - Kept for compatibility: nothing is loaded from it any more
 * @param colorScheme - The color scheme: a 2.0 preset loads only its comp (each scheme's is a download of its own); `rippleWave`
 * draws light and dark from the same film (with reduced motion: its still in this scheme)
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
  await Promise.all([loadFreshEngine(), loadComps[preset](colorScheme)]);
};

export { preloadRazorSenseAssets };
