import React from 'react';
import { RzpGlass } from './RzpGlass';
import { preloadLegacyAssets } from './utils';
import type { RzpGlassProps } from './types';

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
  /**
   * the props the screen gave `RazorSense`: today's renderer takes its shader and video ones (`startTime`, `zoom`, the gradient
   * maps, `assetsPath`...) as before (the PR review: they were documented as applying to `rippleWave` and reached nothing). Its box,
   * preset and callbacks are RazorSense's own
   */
  glassProps?: RzpGlassProps;
};

/** what RazorSense keeps for its own box and passes on itself: not handed to the glass */
const OWN_PROPS: ReadonlySet<string> = new Set([
  'width',
  'height',
  'className',
  'style',
  'preset',
  'paused',
  'onLoad',
  'onError',
  // (circleSlideUp's orb: not a glass setting)
  'orbSize',
]);

const glassOf = (props: RzpGlassProps | undefined): RzpGlassProps =>
  Object.fromEntries(
    Object.entries(props ?? {}).filter(([key]) => !OWN_PROPS.has(key)),
  ) as RzpGlassProps;

/** for now, today's renderer: the ray pulse video through the glass shader, filling its parent, with the screen's settings */
const RippleWave = ({
  isPaused,
  onLoad,
  onError,
  glassProps,
}: RippleWaveProps): React.ReactElement => (
  <RzpGlass
    {...glassOf(glassProps)}
    preset="rippleWave"
    width="100%"
    height="100%"
    paused={isPaused}
    onLoad={onLoad}
    onError={onError}
  />
);

/** what `preloadRazorSenseAssets('rippleWave')` loads: for now, its video and gradient maps from the CDN (or `assetsPath`) */
const preloadRippleWave = (
  colorScheme: 'light' | 'dark' = 'light',
  assetsPath?: string,
): Promise<void> => preloadLegacyAssets('rippleWave', assetsPath, colorScheme);

export { RippleWave, preloadRippleWave };
export type { RippleWaveProps };
