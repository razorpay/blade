import React from 'react';
import type { TextStyle } from 'react-native';
import {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { ShimmerContextValue } from '~components/Shimmer/types';
import { SHIMMER_STRENGTH } from '~components/Shimmer/ShimmerContext';
import { useTheme } from '~components/BladeProvider';
import { castNativeType } from '~utils';

/**
 * Returns the animated style that pulses a BaseText while its <Shimmer> is playing.
 * Uses the same duration, delay, easing and repeat count as the web sweep, so both platforms keep the same rhythm.
 */
const useShimmerPaint = (
  shimmer: ShimmerContextValue,
  baseOpacity: number | undefined,
): TextStyle => {
  const { theme } = useTheme();
  const isReducedMotion = useReducedMotion();
  // 0 = normal text, 1 = dimmest point of the pulse
  const progress = useSharedValue(0);

  const sweepMs = theme.motion.duration[shimmer.duration];
  const delayMs = theme.motion.delay[shimmer.delay];
  const easing = castNativeType(theme.motion.easing.standard);
  const repeatCount = shimmer.repeat === 'infinite' ? -1 : shimmer.repeat;

  React.useEffect(() => {
    if (isReducedMotion || !shimmer.hasStarted) {
      cancelAnimation(progress);
      progress.value = 0;
      return undefined;
    }
    // One cycle = dim and recover over the sweep time, then rest for the same time, like the web cycle
    const cycle = withSequence(
      withTiming(1, { duration: sweepMs / 2, easing }),
      withTiming(0, { duration: sweepMs / 2, easing }),
      withTiming(0, { duration: sweepMs }),
    );
    progress.value = withDelay(delayMs, withRepeat(cycle, repeatCount));
    return () => cancelAnimation(progress);
  }, [isReducedMotion, shimmer.hasStarted, sweepMs, delayMs, easing, repeatCount, progress]);

  // React Native text cannot clip a gradient to its letters, so native dims the whole text instead of
  // moving a band: down to the same strength the web band uses, then back, once per sweep
  const restingOpacity = baseOpacity ?? 1;
  return useAnimatedStyle<TextStyle>(() => ({
    opacity: restingOpacity * (1 - (1 - SHIMMER_STRENGTH) * progress.value),
  }));
};

export { useShimmerPaint };
