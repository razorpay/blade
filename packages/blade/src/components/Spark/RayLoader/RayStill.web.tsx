/**
 * Ray's Dash film as stills, for RayLoader and RazorSense's rippleWave: his first frame while the film loads, and the film's
 * reduced-motion frame in its place with reduced motion (and then nothing of the film is loaded).
 */
import React, { useEffect, useRef, useState } from 'react';
import type { RAY_BOX } from '../Ray/rayBox';

type RaySize = keyof typeof RAY_BOX;
type ColorScheme = 'light' | 'dark';
/** Where a still sits in the box (see RayStill). */
type StillBox = number[];
/** His first frame at one size, light and dark (a module per size: engine/dashStillMedium, engine/dashStillSmall). */
type StartStill = { light: string; dark: string; box: StillBox };
/** Reduced motion's still at one size and scheme. */
type ReducedStill = { src: string; box: StillBox };

/**
 * Reduced motion's stills, a module per size and scheme: a page with reduced motion downloads only the one it shows (about 3.6 KB
 * of the 13.4 KB the four come to, gzipped).
 */
const REDUCED_STILLS: Record<
  RaySize,
  Record<ColorScheme, () => Promise<{ DASH_STILL_REDUCED: unknown }>>
> = {
  medium: {
    light: () => import('../Ray/engine/dashStillReducedMediumLight'),
    dark: () => import('../Ray/engine/dashStillReducedMediumDark'),
  },
  small: {
    light: () => import('../Ray/engine/dashStillReducedSmallLight'),
    dark: () => import('../Ray/engine/dashStillReducedSmallDark'),
  },
};

/** Reduced motion's still for his size and scheme (its module: only that one downloads). */
const loadReducedStill = (size: RaySize, colorScheme: ColorScheme): Promise<ReducedStill> =>
  REDUCED_STILLS[size][colorScheme]().then(
    ({ DASH_STILL_REDUCED }) => DASH_STILL_REDUCED as ReducedStill,
  );

/** How long a still takes to fade out as RayLoader leaves (ms): RazorSenseLoader's still's, with its curve (CSS's own `ease`). */
const STILL_FADE = 400;

/** Read as a director would start (in an effect: never on a server). */
const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * With reduced motion (`isReduced`, read as he mounts): the film's reduced-motion frame for his size and scheme, once its module is in;
 * null till then, and while another size's or scheme's comes in (his first frame shows meanwhile). `onLoad` once it first shows;
 * `onError` if its module doesn't load.
 */
const useReducedStill = (
  isReduced: boolean,
  size: RaySize,
  colorScheme: ColorScheme,
  { onLoad, onError }: { onLoad?: () => void; onError?: (error: unknown) => void } = {},
): ReducedStill | null => {
  // (with the size and scheme it's for: one that's still coming in for another shows his first frame meanwhile)
  const [loaded, setLoaded] = useState<{
    size: RaySize;
    colorScheme: ColorScheme;
    still: ReducedStill;
  } | null>(null);
  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const hasShownRef = useRef(false);

  useEffect(() => {
    if (!isReduced) return undefined;
    let isCurrent = true;
    loadReducedStill(size, colorScheme)
      .then((still) => {
        if (!isCurrent) return;
        setLoaded({ size, colorScheme, still });
        if (!hasShownRef.current) {
          hasShownRef.current = true;
          onLoadRef.current?.();
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) onErrorRef.current?.(error); // (his first frame stays)
      });
    return () => {
      isCurrent = false;
    };
  }, [isReduced, size, colorScheme]);

  return isReduced && loaded?.size === size && loaded.colorScheme === colorScheme
    ? loaded.still
    : null;
};

/**
 * A frame of his film as a still (Ray Studio's dash_still.py, 2x WebP), where the film draws it: his path is in % of the box's width and
 * his floor at 0.76 of its height, so `box` is a share of each plus a few px. (A box under about two of his widths tall draws him smaller
 * in the film; the still stays his size.)
 * - His first frame (1.1–1.7 KB each), from the first render (a server's too) until his film has drawn him, so the box isn't empty
 *   while his director, the engine and his film download (about 70 KB: the first seconds of a slow connection). Each size is a module
 *   of its own, imported by the component that shows it (rippleWave, medium only, has none of small's).
 * - With reduced motion, in its place once its module is in (3–4.5 KB each, useReducedStill): the film's reduced-motion frame,
 *   mid-dash with the wind frozen, and none of the 70 KB downloaded.
 */
const RayStill = ({
  src,
  box,
  isFadingOut = false,
}: {
  src: string;
  box: StillBox;
  /** fading out over STILL_FADE (RayLoader leaving with his still up) */
  isFadingOut?: boolean;
}): React.ReactElement => {
  const [leftShare, leftPx, topShare, topPx, width, height] = box;
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      style={{
        position: 'absolute',
        left: `calc(${leftShare * 100}% + ${leftPx}px)`,
        top: `calc(${topShare * 100}% + ${topPx}px)`,
        width: `${width}px`,
        height: `${height}px`,
        maxWidth: 'none',
        userSelect: 'none', // (no pointer: the stage has none)
        ...(isFadingOut ? { opacity: 0, transition: `opacity ${STILL_FADE}ms` } : null),
      }}
    />
  );
};

export { RayStill, STILL_FADE, loadReducedStill, prefersReducedMotion, useReducedStill };
export type { StartStill, ReducedStill };
