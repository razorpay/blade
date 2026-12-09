import React, { useEffect, useRef, useState } from 'react';
import type { RayLoaderMount } from '../RayLoader/RayLoaderMount';
import {
  RayStill,
  loadReducedStill,
  prefersReducedMotion,
  useReducedStill,
} from '../RayLoader/RayStill';
import { DASH_STILL_MEDIUM } from '../Ray/engine/dashStillMedium';
import { canDraw } from '../Ray/canDraw';
import type { FilmModule } from '../Ray/engineTypes';
import type { RzpGlassProps } from './types';
import { logger } from '~utils/logger';

/**
 * `RazorSense`'s `rippleWave`, in a module of its own (the wrapper imports it only for that preset): Ray's Dash film from
 * `RayLoader`, held. He charges, dashes and holds the dash across the box for as long as it's shown, as the loader does while a
 * page loads, with no finish. It's the same director, engine and film as the loader's, loaded only as it mounts (or by
 * `preloadRippleWave`).
 */
type RippleWaveProps = {
  /** his frame stays as it is (nothing drawn) until it's false again */
  isPaused?: boolean;
  colorScheme: 'light' | 'dark';
  /** once he's showing: his film's first frame, or reduced motion's still */
  onLoad?: () => void;
  /** he can't animate here (no canvas, or his director or film didn't load): his still stays */
  onError?: (error?: unknown) => void;
  /**
   * the props the screen gave `RazorSense`, for the warning in development: today's glass, shader and video ones (`startTime`,
   * `zoom`, the gradient maps, `assetsPath`...) set up the renderer `rippleWave` drew with before it drew Ray, so they set nothing
   */
  glassProps?: RzpGlassProps;
};

/** In development, once as it mounts: the props it was given that set nothing now, named, so a screen can drop them. */
const useIgnoredPropsWarning = (glassProps: RzpGlassProps | undefined): void => {
  useEffect(() => {
    if (!__DEV__ || !glassProps) return;
    // what it takes of them (its box's, and these: RazorSense.web.tsx passes them on); here, so a production build has none of it
    const used: ReadonlyArray<keyof RzpGlassProps> = [
      'preset',
      'width',
      'height',
      'className',
      'style',
      'paused',
      'onLoad',
      'onError',
    ];
    const ignored = Object.keys(glassProps).filter(
      (name) =>
        glassProps[name as keyof RzpGlassProps] !== undefined &&
        !used.includes(name as keyof RzpGlassProps),
    );
    if (ignored.length === 0) return;
    logger({
      type: 'warn',
      moduleName: 'RazorSense',
      message: `rippleWave draws Ray's dash now (RayLoader's Dash film), not today's glass, shader and video, so ${
        ignored.length === 1 ? 'this prop sets' : 'these props set'
      } nothing: ${ignored.join(', ')}.`,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per mount
  }, []);
};

// his width: the dashboard's Ray (the screens that use rippleWave are full-page loaders). His first frame at that size only (its
// module: none of the small size's)
const SIZE = 'medium';
const START_STILL = DASH_STILL_MEDIUM;

// centred in the box: the film stands him on a floor at FLOOR of its stage's height (as RayLoader shows him), so the stage is moved
// to put his held dash's middle at the box's middle. Measured in Ray Studio's Dash film at his 48 px over the held dash (and its
// reduced-motion frame): his body 31-32 px tall, its middle 16 px above the floor and 2.5 px right of the stage's middle.
const FLOOR = 0.76;
const MIDDLE_ABOVE_FLOOR = 16;
const MIDDLE_RIGHT = 2.5;
const STAGE_TOP = `calc(${Math.round((0.5 - FLOOR) * 100)}% + ${MIDDLE_ABOVE_FLOOR}px)`;

/**
 * Fills its parent, with Ray's held dash in its middle (his film's stage moved up, its stills with it). His first frame as a still
 * from the first render until his film has drawn him (it stays if he can't be drawn); with reduced motion, the film's
 * reduced-motion frame as a still, and nothing of the film loaded.
 */
const RippleWave = ({
  isPaused = false,
  colorScheme,
  onLoad,
  onError,
  glassProps,
}: RippleWaveProps): React.ReactElement => {
  useIgnoredPropsWarning(glassProps);
  const boxRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<RayLoaderMount | null>(null);
  const optionsRef = useRef({ size: SIZE, colorScheme, isPaused } as const);
  optionsRef.current = { size: SIZE, colorScheme, isPaused };
  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const [isFilmShown, setIsFilmShown] = useState(false);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  // (onLoad once it shows; if it doesn't load, his first frame stays)
  const reducedStill = useReducedStill(isReducedMotion, SIZE, colorScheme, { onLoad, onError });

  useEffect(() => {
    if (!boxRef.current) return undefined;
    let mount: RayLoaderMount | null = null;
    let isUnmounted = false;
    const failed = (error: unknown): void => {
      if (!isUnmounted) onErrorRef.current?.(error);
    };
    if (prefersReducedMotion()) {
      setIsReducedMotion(true);
      return undefined;
    }
    if (!canDraw()) {
      failed(new Error('RazorSense rippleWave: no canvas to draw Ray on'));
      return undefined;
    }
    import('../RayLoader/RayLoaderMount')
      .then((module) => {
        if (isUnmounted || !boxRef.current) return;
        mount = new module.RayLoaderMount(
          boxRef.current,
          optionsRef.current,
          {
            onShown: () => {
              if (isUnmounted) return;
              setIsFilmShown(true);
              onLoadRef.current?.();
            },
            onError: failed,
          },
          true, // (held: no finish, never done)
        );
        mountRef.current = mount;
      })
      .catch(failed);
    return () => {
      isUnmounted = true;
      mount?.dispose();
      mountRef.current = null;
    };
  }, []);

  useEffect(() => {
    mountRef.current?.update(optionsRef.current);
  }, [colorScheme, isPaused]);

  return (
    <div
      aria-hidden
      style={{
        position: 'relative',
        overflow: 'hidden',
        pointerEvents: 'none',
        width: '100%',
        height: '100%',
      }}
    >
      {/* his stage: the box's size, moved so his held dash is in the box's middle (what's above it is cut, nothing's below) */}
      <div
        ref={boxRef}
        style={{
          position: 'absolute',
          left: `${-MIDDLE_RIGHT}px`,
          top: STAGE_TOP,
          width: '100%',
          height: '100%',
        }}
      >
        {isFilmShown ? null : (
          <RayStill
            src={reducedStill?.src ?? START_STILL[colorScheme]}
            box={reducedStill?.box ?? START_STILL.box}
          />
        )}
      </div>
    </div>
  );
};

/**
 * What `preloadRazorSenseAssets('rippleWave')` loads, so he starts as soon as it mounts: his director, the engine and his film
 * (with reduced motion, only its still in the color scheme: the film draws light and dark, so otherwise the color scheme picks
 * nothing). Nothing comes from the CDN, so `assetsPath` is accepted and ignored.
 */
const preloadRippleWave = async (
  colorScheme: 'light' | 'dark' = 'light',
  _assetsPath?: string,
): Promise<void> => {
  if (prefersReducedMotion()) {
    await loadReducedStill(SIZE, colorScheme);
    return;
  }
  await Promise.all([
    import('../RayLoader/RayLoaderMount'),
    import('../Ray/engine').then(({ FILMS }) =>
      (FILMS as Record<string, () => Promise<FilmModule>>).dash(),
    ),
  ]);
};

export { RippleWave, preloadRippleWave };
export type { RippleWaveProps };
