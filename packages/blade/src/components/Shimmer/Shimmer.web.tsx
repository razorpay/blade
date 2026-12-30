import React from 'react';
import { ShimmerContext, SHIMMER_VARS } from './ShimmerContext';
import { useShimmerContextValue } from './useShimmerContextValue';
import type { ShimmerProps } from './types';

type ShimmerGroup = {
  registerElement: (element: HTMLElement) => () => void;
  isInView: boolean;
};

/**
 * Keeps track of every text piece that paints the shimmer, measures them as one area,
 * and tells each piece where it sits inside that area.
 */
const useShimmerGroup = (waitsForView: boolean): ShimmerGroup => {
  const elementsRef = React.useRef(new Set<HTMLElement>());
  const frameRef = React.useRef<number | undefined>(undefined);
  const resizeObserverRef = React.useRef<ResizeObserver | null>(null);
  const intersectionObserverRef = React.useRef<IntersectionObserver | null>(null);
  // A ref as well as state, so pieces that mount after the group started are not observed again
  const hasBeenInViewRef = React.useRef(false);
  const [isInView, setIsInView] = React.useState(false);

  const measure = React.useCallback((): void => {
    frameRef.current = undefined;
    // Leave out text nobody can see, like VisuallyHidden screen-reader labels (1px, parked 10,000px off-screen).
    // Counting them would stretch the group and the band would never cross the visible text.
    const measured = Array.from(elementsRef.current)
      .map((element) => ({ element, rect: element.getBoundingClientRect() }))
      .filter(({ rect }) => rect.width > 1 && rect.height > 1);
    if (measured.length === 0) return;
    const elements = measured.map(({ element }) => element);
    const rects = measured.map(({ rect }) => rect);
    const groupLeft = Math.min(...rects.map((rect) => rect.left));
    const groupWidth = Math.max(...rects.map((rect) => rect.right)) - groupLeft;
    if (groupWidth <= 0) return;
    elements.forEach((element, index) => {
      const offsetFromGroup = rects[index].left - groupLeft;
      element.style.setProperty(SHIMMER_VARS.size, `${groupWidth * 3}px`);
      element.style.setProperty(SHIMMER_VARS.from, `${-2 * groupWidth - offsetFromGroup}px`);
      element.style.setProperty(SHIMMER_VARS.to, `${-offsetFromGroup}px`);
    });
  }, []);

  // Many pieces register in the same render, so measure once on the next frame instead of once per piece
  const scheduleMeasure = React.useCallback((): void => {
    if (frameRef.current !== undefined || typeof requestAnimationFrame === 'undefined') return;
    frameRef.current = requestAnimationFrame(measure);
  }, [measure]);

  // Observers are created on first use, so a Shimmer with nothing registered creates none
  const ensureResizeObserver = React.useCallback((): ResizeObserver | null => {
    if (!resizeObserverRef.current && typeof ResizeObserver !== 'undefined') {
      resizeObserverRef.current = new ResizeObserver(scheduleMeasure);
    }
    return resizeObserverRef.current;
  }, [scheduleMeasure]);

  const ensureIntersectionObserver = React.useCallback((): IntersectionObserver | null => {
    if (!intersectionObserverRef.current && typeof IntersectionObserver !== 'undefined') {
      intersectionObserverRef.current = new IntersectionObserver(
        (entries) => {
          // The whole group starts together as soon as any piece is mostly visible
          if (entries.some((entry) => entry.isIntersecting)) {
            hasBeenInViewRef.current = true;
            setIsInView(true);
            intersectionObserverRef.current?.disconnect();
          }
        },
        // same "mostly visible" threshold the other motion presets use for in-view
        { threshold: 0.8 },
      );
    }
    return intersectionObserverRef.current;
  }, []);

  const registerElement = React.useCallback(
    (element: HTMLElement): (() => void) => {
      elementsRef.current.add(element);
      ensureResizeObserver()?.observe(element);
      if (waitsForView && !hasBeenInViewRef.current) ensureIntersectionObserver()?.observe(element);
      scheduleMeasure();
      return () => {
        elementsRef.current.delete(element);
        resizeObserverRef.current?.unobserve(element);
        intersectionObserverRef.current?.unobserve(element);
        Object.values(SHIMMER_VARS).forEach((name) => element.style.removeProperty(name));
        scheduleMeasure();
      };
    },
    [waitsForView, ensureResizeObserver, ensureIntersectionObserver, scheduleMeasure],
  );

  // Pieces can move relative to each other without changing size, like centred text on a window resize
  React.useEffect(() => {
    window.addEventListener('resize', scheduleMeasure);
    return () => window.removeEventListener('resize', scheduleMeasure);
  }, [scheduleMeasure]);

  React.useEffect(
    () => () => {
      resizeObserverRef.current?.disconnect();
      intersectionObserverRef.current?.disconnect();
      if (frameRef.current !== undefined) cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  return { registerElement, isInView };
};

/**
 * ## Shimmer
 *
 * Shimmer is a motion preset that sweeps a light band across Blade text to draw the eye to it.
 * It renders no element of its own, so it does not change layout.
 * Every Blade text inside shares one band, so split text like `Amount` sweeps as one.
 *
 * ### Usage
 *
 * ```jsx
 * <Shimmer motionTriggers={['in-view']}>
 *   <Link href="#">Big amount? Collect in instalments</Link>
 * </Shimmer>
 * ```
 */
const Shimmer = ({ children, ...settings }: ShimmerProps): React.ReactElement => {
  const waitsForView = settings.motionTriggers?.includes('in-view') ?? false;
  const { registerElement, isInView } = useShimmerGroup(waitsForView);
  const value = useShimmerContextValue(settings, {
    hasStarted: !waitsForView || isInView,
    registerElement,
  });
  return <ShimmerContext.Provider value={value}>{children}</ShimmerContext.Provider>;
};

export { Shimmer };
