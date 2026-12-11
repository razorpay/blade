import React, { forwardRef, useEffect, useRef, useState } from 'react';
import type { RayLoaderMount } from './RayLoaderMount';
import type { RayLoaderProps } from './types';
import { canDraw } from '../Ray/canDraw';
import { RAY_BOX } from '../Ray/rayBox';
import { RayStill, STILL_FADE, prefersReducedMotion, useReducedStill } from './RayStill';
import type { StartStill } from './RayStill';
import { DASH_STILL_MEDIUM } from '../Ray/engine/dashStillMedium';
import { DASH_STILL_SMALL } from '../Ray/engine/dashStillSmall';
import { useTheme } from '~components/BladeProvider';
import BaseBox from '~components/Box/BaseBox';
import type { BaseBoxProps } from '~components/Box/BaseBox';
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

// in sight: its tab showing and its box on the screen (read once, as the page is ready: a box scrolled away, in a hidden container
// or in a hidden tab has no one to see a fade)
const isInSight = (box: HTMLElement): boolean => {
  if (document.visibilityState === 'hidden') return false;
  const { top, left, bottom, right, width, height } = box.getBoundingClientRect();
  return (
    width > 0 &&
    height > 0 &&
    bottom > 0 &&
    right > 0 &&
    top < window.innerHeight &&
    left < window.innerWidth
  );
};

// `width`/`height`: any CSS length, a number in px (BaseBox takes it as given: it's no spacing token)
const cssLength = (length: string | number): BaseBoxProps['width'] =>
  (typeof length === 'number' ? `${length}px` : length) as BaseBoxProps['width'];

// his first frame at each size, from the first render (a server's too): either size can be asked for
const START_STILLS: Record<keyof typeof RAY_BOX, StartStill> = {
  medium: DASH_STILL_MEDIUM,
  small: DASH_STILL_SMALL,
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
  // reduced motion: the film's own reduced-motion frame as a still (once its module is in), and no director, engine or film
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const reducedStill = useReducedStill(isReducedMotion, size, scheme); // (if it doesn't load, his first frame stays)
  const isDoneRef = useRef(false);
  const complete = (): void => {
    if (isDoneRef.current) return;
    isDoneRef.current = true;
    setIsDone(true);
    onCompleteRef.current?.();
  };
  // the page is ready and he's going. With his still up (his film never drew him, or reduced motion) and in sight, it fades out first
  // (STILL_FADE, as RazorSenseLoader's still does), then onComplete and his box goes; else at once (his film has played his finish,
  // or no one would see a fade)
  const [isLeaving, setIsLeaving] = useState(false);
  const fadeTimerRef = useRef(0);
  const leave = (): void => {
    if (isDoneRef.current || fadeTimerRef.current) return;
    if (isFilmShown || !boxRef.current || !isInSight(boxRef.current)) {
      complete();
      return;
    }
    setIsLeaving(true);
    fadeTimerRef.current = window.setTimeout(complete, STILL_FADE);
  };
  useEffect(() => () => window.clearTimeout(fadeTimerRef.current), []);
  // he's gone, or there's nothing to show (his film gave up or didn't load): he leaves once the page is ready too, never while it's
  // still loading (a slow or failed chunk mustn't call onComplete early)
  const isGoneRef = useRef(false);
  const gone = (): void => {
    isGoneRef.current = true;
    if (!isLoadingRef.current) leave();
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
      setIsReducedMotion(true); // (read as he mounts, as his director would)
      return undefined;
    }
    if (!canDraw()) return undefined;
    import('./RayLoaderMount')
      .then((module) => {
        if (isUnmounted || !boxRef.current || isDoneRef.current || fadeTimerRef.current) return;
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
    // to wait for, only his still's fade, and a download that stalls mustn't hold up onComplete; the director's import does nothing
    // once he's leaving)
    if (isGoneRef.current || !canDraw() || !mountRef.current) leave();
    else mountRef.current.finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as loading ends only (leave is this render's, new each render)
  }, [isLoading]);

  if (isDone) return null;

  const boxHeight = height ?? RAY_BOX[size].width * HEIGHT_IN_WIDTHS; // (his width: Ray's own sizes)
  const still = reducedStill ?? { src: START_STILLS[size][scheme], box: START_STILLS[size].box };
  // the box is its own size (so a share of its parent, `height="100%"`, is the parent's) and cuts what falls below it (through the floor)
  return (
    <BaseBox
      ref={mergedRef as never}
      width={cssLength(width)}
      height={cssLength(boxHeight)}
      overflow="hidden"
      {...makeAccessible({ role: 'progressbar', label: accessibilityLabel })}
      {...metaAttribute({ name: MetaConstants.RayLoader, testID })}
      {...makeAnalyticsAttribute(rest)}
      {...getStyledProps(rest)}
    >
      {/* his stage: all of the box, his film drawn across it */}
      <div
        ref={boxRef}
        style={{ position: 'relative', width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        {isFilmShown ? null : <RayStill src={still.src} box={still.box} isFadingOut={isLeaving} />}
      </div>
    </BaseBox>
  );
};

const RayLoader = assignWithoutSideEffects(forwardRef(_RayLoader), {
  displayName: 'RayLoader',
  componentId: 'RayLoader',
});

export { RayLoader };
