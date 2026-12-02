import React, { forwardRef, useEffect, useRef, useState } from 'react';
import type { RayLoaderMount } from './RayLoaderMount';
import type { RayLoaderProps } from './types';
import { canDraw } from '../Ray/canDraw';
import { RAY_BOX } from '../Ray/rayBox';
import { DASH_STILL } from '../Ray/engine/dashStill';
import { useTheme } from '~components/BladeProvider';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { makeAccessible } from '~utils/makeAccessible';
import { useMergeRefs } from '~utils/useMergeRefs';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import type { BladeElementRef } from '~utils/types';

// his box's height by default, in his widths: room for his charge (he pulls back tall), the dash, his jump at the finish and the
// floor he drops through (Ray Studio's Dash film, measured over its whole run)
const HEIGHT_IN_WIDTHS = 4;

type Still = { light: string; dark: string; box: number[] };
type Stills = Record<keyof typeof RAY_BOX, Still>;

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

/**
 * The Ray loader (secondary): Ray charges up and dashes across his box while the page loads, and when it's ready (`isLoading`
 * false) he slides on, turns round, jumps and drops through the floor, then `onComplete` is called. Drawn by Ray Studio's Dash
 * film, on Ray's engine.
 */
const _RayLoader = (
  {
    isLoading = true,
    onComplete,
    size = 'medium',
    width = '100%',
    height,
    accessibilityLabel = 'Loading',
    testID,
    ...rest
  }: RayLoaderProps,
  ref: React.Ref<BladeElementRef>,
): React.ReactElement | null => {
  const { colorScheme } = useTheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const boxRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<RayLoaderMount | null>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergeRefs(ref, outerRef);
  const optionsRef = useRef({ size, colorScheme: scheme } as const);
  optionsRef.current = { size, colorScheme: scheme };
  const isLoadingRef = useRef(isLoading);
  isLoadingRef.current = isLoading;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  // once he's gone (or there was nothing to show), it's done for this mount: onComplete once, and it renders nothing (its box goes,
  // so the page's content can take its place without a layout gap)
  const [isDone, setIsDone] = useState(false);
  // his film has drawn him: his still goes (it stays if his film never comes, as a still loader, till the page is ready)
  const [isFilmShown, setIsFilmShown] = useState(false);
  // reduced motion: the film's own reduced-motion frame as a still, and no director, engine or film (once its module is in)
  const [reducedStills, setReducedStills] = useState<Stills | null>(null);
  const isDoneRef = useRef(false);
  const complete = (): void => {
    if (isDoneRef.current) return;
    isDoneRef.current = true;
    setIsDone(true);
    onCompleteRef.current?.();
  };
  // he's gone, or there's nothing to show (his film gave up or didn't load): onComplete once the page is ready too, never while it's
  // still loading (a slow or failed chunk mustn't call it early)
  const isGoneRef = useRef(false);
  const gone = (): void => {
    isGoneRef.current = true;
    if (!isLoadingRef.current) complete();
  };
  const goneRef = useRef(gone);
  goneRef.current = gone;

  // his director, engine and film load with his first render, chunks of their own, so an app that doesn't show the loader never
  // downloads them
  useEffect(() => {
    if (!boxRef.current) return undefined;
    let mount: RayLoaderMount | null = null;
    let isUnmounted = false;
    if (prefersReducedMotion()) {
      // (read as he mounts, as his director would; its still if its module doesn't load: his first frame stays)
      import('../Ray/engine/dashStillReduced')
        .then(({ DASH_STILL_REDUCED }) => {
          if (!isUnmounted) setReducedStills(DASH_STILL_REDUCED as Stills);
        })
        .catch(() => undefined);
      return () => {
        isUnmounted = true;
      };
    }
    if (!canDraw()) return undefined;
    import('./RayLoaderMount')
      .then((module) => {
        if (isUnmounted || !boxRef.current || isDoneRef.current) return;
        mount = new module.RayLoaderMount(boxRef.current, optionsRef.current, {
          onDone: () => goneRef.current(),
          onShown: () => setIsFilmShown(true),
        });
        mountRef.current = mount;
        if (!isLoadingRef.current) mount.finish(); // (ready while he was loading: done at once)
      })
      .catch((error: unknown) => {
        if (isUnmounted) return;
        if (__DEV__) console.error('[RayLoader] its director failed to load', error);
        goneRef.current();
      });
    return () => {
      isUnmounted = true;
      mount?.dispose();
      mountRef.current = null;
    };
  }, []);

  useEffect(() => {
    mountRef.current?.update(optionsRef.current);
  }, [size, scheme]);

  // done: his director (its film asleep) is let go of with the box
  useEffect(() => {
    if (!isDone) return;
    mountRef.current?.dispose();
    mountRef.current = null;
  }, [isDone]);

  useEffect(() => {
    if (isLoading) return;
    // (gone already, nothing to draw him on, reduced motion (his still, no director), or his director not loaded yet: there's no finish
    // to wait for, and a download that stalls mustn't hold up onComplete; the director's import does nothing once it's done)
    if (isGoneRef.current || !canDraw() || !mountRef.current) complete();
    else mountRef.current.finish();
  }, [isLoading]);

  if (isDone) return null;

  const boxHeight = height ?? RAY_BOX[size].width * HEIGHT_IN_WIDTHS; // (his width: Ray's own sizes)
  return (
    <BaseBox
      ref={mergedRef as never}
      {...makeAccessible({ role: 'progressbar', label: accessibilityLabel })}
      {...metaAttribute({ name: MetaConstants.RayLoader, testID })}
      {...makeAnalyticsAttribute(rest)}
      {...getStyledProps(rest)}
    >
      {/* his stage: the box's own size (any CSS length), his film drawn across it; what falls below it (through the floor) is cut */}
      <div
        ref={boxRef}
        style={{
          position: 'relative',
          overflow: 'hidden',
          pointerEvents: 'none',
          width: typeof width === 'number' ? `${width}px` : width,
          height: typeof boxHeight === 'number' ? `${boxHeight}px` : boxHeight,
        }}
      >
        {isFilmShown ? null : (
          <RayStill still={(reducedStills ?? (DASH_STILL as Stills))[size]} colorScheme={scheme} />
        )}
      </div>
    </BaseBox>
  );
};

const RayLoader = assignWithoutSideEffects(forwardRef(_RayLoader), {
  displayName: 'RayLoader',
  componentId: 'RayLoader',
});

export { RayLoader };
