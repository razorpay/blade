import React from 'react';
import { RzpGlass } from './RzpGlass';
import { preloadLegacyAssets } from './utils';

/**
 * `RazorSense`'s `rippleWave`, in a module of its own: the wrapper imports it only for that preset, and #4137 (Ray's loader)
 * replaces this module's body with `RayLoader`'s look, keeping its exports and props.
 */
type RippleWaveProps = {
  isPaused?: boolean;
  // (today's renderer reads Blade's color scheme itself; RayLoader's look in #4137 takes it from here)
  // eslint-disable-next-line react/no-unused-prop-types
  colorScheme: 'light' | 'dark';
  /** once it's showing */
  onLoad?: () => void;
  /** it can't animate here */
  onError?: (error?: unknown) => void;
};

/** for now, today's renderer: the ray pulse video through the glass shader, filling its parent */
const RippleWave = ({ isPaused, onLoad, onError }: RippleWaveProps): React.ReactElement => (
  <RzpGlass
    preset="rippleWave"
    width="100%"
    height="100%"
    paused={isPaused}
    onLoad={onLoad}
    onError={onError}
  />
);

/** what `preloadRazorSenseAssets('rippleWave')` loads: for now, its video and gradient maps from the CDN */
const preloadRippleWave = (colorScheme: 'light' | 'dark' = 'light'): Promise<void> =>
  preloadLegacyAssets('rippleWave', undefined, colorScheme);

export { RippleWave, preloadRippleWave };
export type { RippleWaveProps };
