import React, { useEffect } from 'react';
import { Path } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { EasingFactoryFn, SharedValue } from 'react-native-reanimated';

import { CHART_FADE_OPACITY } from '../CommonChartComponents/tokens';
import { getDonutSlice } from './donutShape';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const FULL_OPACITY = 1;

type AnimatedDonutSliceProps = {
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  /** Fixed start angle of the slice, in recharts degrees (CCW-positive with y flipped). */
  startAngle: number;
  /** Target end angle of the slice; the drawn arc sweeps from `startAngle` to here. */
  endAngle: number;
  /** The slice's paint, a colour or a gradient `url(#…)`. The fill and the corner stroke use it. */
  paint: string;
  /** Shared 0→1 progress driving the sweep-in draw. Shared across every slice. */
  sweepProgress: SharedValue<number>;
  /** When true the slice fades to a muted opacity (another slice is active). */
  isDimmed: boolean;
  onPress?: () => void;
  motionDuration: number;
  motionEasing: EasingFactoryFn;
};

/**
 * A single animated donut slice.
 *
 * - The sweep-in draw is produced by `useAnimatedProps` recomputing the arc `d`
 *   from the shared `sweepProgress` (mirrors recharts' mount/data-change draw-in).
 * - The highlight is an animated `opacity` (1 ↔ the shared fade level) — the touch equivalent of
 *   the web hover dim on non-active slices.
 *
 * A static `d`/`opacity` is also passed so the fully-drawn slice renders even in
 * environments where the reanimated driver is mocked (e.g. jest snapshots).
 */
const AnimatedDonutSlice = ({
  cx,
  cy,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  paint,
  sweepProgress,
  isDimmed,
  onPress,
  motionDuration,
  motionEasing,
}: AnimatedDonutSliceProps): React.ReactElement => {
  const opacity = useSharedValue(FULL_OPACITY);

  useEffect(() => {
    opacity.value = withTiming(isDimmed ? CHART_FADE_OPACITY : FULL_OPACITY, {
      duration: motionDuration,
      easing: motionEasing,
    });
    return () => {
      cancelAnimation(opacity);
    };
  }, [isDimmed, motionDuration, motionEasing, opacity]);

  const staticSlice = getDonutSlice({
    cx,
    cy,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
  });

  const animatedProps = useAnimatedProps(() => {
    // Once the sweep is done, a dim fade only changes the opacity: the slice stays as it is.
    const { d, strokeWidth } =
      sweepProgress.value >= 1
        ? staticSlice
        : getDonutSlice({
            cx,
            cy,
            innerRadius,
            outerRadius,
            startAngle,
            endAngle: startAngle + (endAngle - startAngle) * sweepProgress.value,
          });
    return { d, strokeWidth, opacity: opacity.value };
  });

  return (
    <AnimatedPath
      d={staticSlice.d}
      // The stroke, in the slice's own paint, rounds the corners: see getDonutSlice.
      fill={paint}
      stroke={paint}
      strokeWidth={staticSlice.strokeWidth}
      strokeLinejoin="round"
      opacity={isDimmed ? CHART_FADE_OPACITY : FULL_OPACITY}
      animatedProps={animatedProps}
      onPress={onPress}
    />
  );
};

export { AnimatedDonutSlice };
