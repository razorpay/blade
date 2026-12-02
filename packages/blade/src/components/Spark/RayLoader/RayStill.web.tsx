/**
 * Ray's Dash film as stills, for RayLoader and RazorSense's rippleWave: his first frame while the film loads, and the film's
 * reduced-motion frame in its place with reduced motion (and then nothing of the film is loaded).
 */
import React from 'react';
import type { RAY_BOX } from '../Ray/rayBox';
import { DASH_STILL } from '../Ray/engine/dashStill';

type Still = { light: string; dark: string; box: number[] };
type Stills = Record<keyof typeof RAY_BOX, Still>;

/** His first frame's stills (in this module: there from the first render, a server's too). */
const START_STILLS = DASH_STILL as Stills;

/** Reduced motion's stills, a module of their own that only a page with reduced motion loads. */
const loadReducedStills = (): Promise<Stills> =>
  import('../Ray/engine/dashStillReduced').then(
    ({ DASH_STILL_REDUCED }) => DASH_STILL_REDUCED as Stills,
  );

/** Read as a director would start (in an effect: never on a server). */
const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A frame of his film as a still (Ray Studio's dash_still.py, 2x WebP), where the film draws it: his path is in % of the box's width and
 * his floor at 0.76 of its height, so `box` is a share of each plus a few px. (A box under about two of his widths tall draws him smaller
 * in the film; the still stays his size.)
 * - DASH_STILL, his first frame (1.1–1.7 KB each), from the first render (a server's too) until his film has drawn him, so the box
 *   isn't empty while his director, the engine and his film download (about 70 KB: the first seconds of a slow connection).
 * - DASH_STILL_REDUCED, with reduced motion, in its place once its module is in (3–4.5 KB each): the film's reduced-motion frame,
 *   mid-dash with the wind frozen, and none of the 70 KB downloaded.
 */
const RayStill = ({
  still,
  colorScheme,
}: {
  still: Still;
  colorScheme: 'light' | 'dark';
}): React.ReactElement => {
  const [leftShare, leftPx, topShare, topPx, width, height] = still.box;
  return (
    <img
      src={still[colorScheme]}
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
      }}
    />
  );
};

export { RayStill, START_STILLS, loadReducedStills, prefersReducedMotion };
export type { Still, Stills };
