import React from 'react';
import { useTheme } from '~components/BladeProvider';
import { castWebType } from '~utils';
import { useIsomorphicLayoutEffect } from '~utils/useIsomorphicLayoutEffect';

type FadeState = {
  /** Where the mark's fade is heading. */
  to: number;
  /** Where the running fade started. */
  from: number;
  /** The running fade, if any. Its timing says how far along it is. */
  animation: Animation | null;
};

type FadeMemory = Map<string | number, FadeState>;

/**
 * Where each mark of a series is in its fade, by the mark's key. One per series, kept for the life
 * of the chart, so a mark that Recharts redraws can carry on from where the one before it was.
 */
const useFadeMemory = (): FadeMemory => React.useState<FadeMemory>(() => new Map())[0];

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

/**
 * Eases a mark's opacity whenever it changes: `motion.duration.quick` with
 * `motion.easing.standard`, instant with reduced motion.
 *
 * A CSS transition can't do this. Recharts redraws its marks whenever the pointer moves to another
 * category, and a new element starts at its final opacity, with nothing to ease from. `memory`
 * remembers how far each mark's fade has got, so its new element picks the fade up from there.
 *
 * Web only: returns a ref for the mark's element.
 */
const useEasedFade = <T extends Element>({
  memory,
  markKey,
  opacity,
  cssProperty,
}: {
  memory: FadeMemory;
  markKey: string | number;
  opacity: number;
  cssProperty: 'opacity' | 'fillOpacity' | 'strokeOpacity' | 'stopOpacity';
}): React.RefObject<T> => {
  const ref = React.useRef<T>(null);
  const { theme } = useTheme();
  const duration = theme.motion.duration.quick;
  const easing = castWebType(theme.motion.easing.standard);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    const last = memory.get(markKey);
    const timing = last?.animation?.effect?.getComputedTiming();
    const progress = typeof timing?.progress === 'number' ? timing.progress : null;
    // Where the mark is now: part way through its last fade, or at its end.
    const current = last
      ? progress === null
        ? last.to
        : last.from + (last.to - last.from) * progress
      : opacity;
    const isSettled = Math.abs(current - opacity) < 0.005;

    if (!element || typeof element.animate !== 'function' || isSettled || prefersReducedMotion()) {
      memory.set(markKey, { to: opacity, from: opacity, animation: null });
      return;
    }
    // Heading the same way as before (a redrawn mark): finish the fade in the time it had left.
    // Heading somewhere new: a full fade from where it is.
    const remaining =
      last && last.to === opacity && timing
        ? Number(timing.activeDuration ?? 0) - Number(timing.localTime ?? 0)
        : duration;
    const animation = element.animate([{ [cssProperty]: current }, { [cssProperty]: opacity }], {
      duration: Math.max(0, Math.min(duration, remaining)),
      easing,
    });
    memory.set(markKey, { to: opacity, from: current, animation });
  }, [opacity, markKey, memory, duration, easing, cssProperty]);

  return ref;
};

export type { FadeMemory };
export { useEasedFade, useFadeMemory };
