import React, { useEffect, useRef, useState } from 'react';
import type { RayLoaderMount } from '../RayLoader/RayLoaderMount';
import {
  RayStill,
  START_STILLS,
  loadReducedStills,
  prefersReducedMotion,
} from '../RayLoader/RayStill';
import type { Stills } from '../RayLoader/RayStill';
import { canDraw } from '../Ray/canDraw';
import type { FilmModule } from '../Ray/engineTypes';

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
};

// his width: the dashboard's Ray (the screens that use rippleWave are full-page loaders)
const SIZE = 'medium';

/**
 * Fills its parent. His first frame as a still from the first render until his film has drawn him (it stays if he can't be
 * drawn); with reduced motion, the film's reduced-motion frame as a still, and nothing of the film loaded.
 */
const RippleWave = ({
  isPaused = false,
  colorScheme,
  onLoad,
  onError,
}: RippleWaveProps): React.ReactElement => {
  const boxRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<RayLoaderMount | null>(null);
  const optionsRef = useRef({ size: SIZE, colorScheme, isPaused } as const);
  optionsRef.current = { size: SIZE, colorScheme, isPaused };
  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const [isFilmShown, setIsFilmShown] = useState(false);
  const [reducedStills, setReducedStills] = useState<Stills | null>(null);

  useEffect(() => {
    if (!boxRef.current) return undefined;
    let mount: RayLoaderMount | null = null;
    let isUnmounted = false;
    const failed = (error: unknown): void => {
      if (!isUnmounted) onErrorRef.current?.(error);
    };
    if (prefersReducedMotion()) {
      loadReducedStills()
        .then((stills) => {
          if (isUnmounted) return;
          setReducedStills(stills);
          onLoadRef.current?.();
        })
        .catch(failed); // (his first frame stays)
      return () => {
        isUnmounted = true;
      };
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
      ref={boxRef}
      aria-hidden
      style={{
        position: 'relative',
        overflow: 'hidden',
        pointerEvents: 'none',
        width: '100%',
        height: '100%',
      }}
    >
      {isFilmShown ? null : (
        <RayStill still={(reducedStills ?? START_STILLS)[SIZE]} colorScheme={colorScheme} />
      )}
    </div>
  );
};

/**
 * What `preloadRazorSenseAssets('rippleWave')` loads, so he starts as soon as it mounts: his director, the engine and his film
 * (with reduced motion, only its still). It draws light and dark from the same film, so the color scheme picks nothing.
 */
const preloadRippleWave = async (_colorScheme: 'light' | 'dark' = 'light'): Promise<void> => {
  if (prefersReducedMotion()) {
    await loadReducedStills();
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
