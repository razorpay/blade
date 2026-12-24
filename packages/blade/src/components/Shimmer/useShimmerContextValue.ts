import React from 'react';
import type { ShimmerContextValue, ShimmerProps } from './types';

const DEFAULT_MOTION_TRIGGERS: NonNullable<ShimmerProps['motionTriggers']> = ['mount'];

/**
 * Applies the Shimmer defaults and returns a context value whose identity only changes when a setting does,
 * so every text inside does not re-render on each parent render. Shared by the web and native Shimmer.
 */
const useShimmerContextValue = (
  {
    isActive = true,
    motionTriggers = DEFAULT_MOTION_TRIGGERS,
    repeat = 2,
    delay = 'gentle',
    duration = 'xgentle',
  }: Omit<ShimmerProps, 'children'>,
  { hasStarted, registerElement }: Pick<ShimmerContextValue, 'hasStarted' | 'registerElement'>,
): ShimmerContextValue => {
  const triggersKey = motionTriggers.join(',');
  return React.useMemo(
    () => ({ isActive, motionTriggers, repeat, delay, duration, hasStarted, registerElement }),
    // motionTriggers is usually an inline array, so compare its contents instead of its identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isActive, triggersKey, repeat, delay, duration, hasStarted, registerElement],
  );
};

export { useShimmerContextValue };
