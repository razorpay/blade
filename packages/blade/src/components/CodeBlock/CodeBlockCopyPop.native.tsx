import React from 'react';
import type { EasingFactoryFn } from 'react-native-reanimated';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '~components/BladeProvider';
import getIn from '~utils/lodashButBetter/get';
import { useDidUpdate } from '~utils/useDidUpdate';
import { castNativeType } from '~utils';
import { makeMotionTime } from '~utils/makeMotionTime';

/**
 * Pops the copy button's icon in when it changes between copy and the check mark. The first
 * render doesn't animate, so the block appears without a flourish.
 */
const CodeBlockCopyPop = ({
  isCopied,
  children,
}: {
  isCopied: boolean;
  children: React.ReactNode;
}): React.ReactElement => {
  const { theme } = useTheme();
  const isReducedMotion = useReducedMotion();
  const duration = castNativeType(makeMotionTime(getIn(theme.motion, 'duration.quick')));
  // the overshoot easing grows the icon a little past full size before it settles
  const easing = getIn(theme.motion, 'easing.overshoot') as EasingFactoryFn;
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useDidUpdate(() => {
    if (isReducedMotion) return;
    scale.value = 0.5;
    opacity.value = 0;
    scale.value = withTiming(1, { duration, easing });
    opacity.value = withTiming(1, { duration, easing });
  }, [isCopied]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
};

export { CodeBlockCopyPop };
