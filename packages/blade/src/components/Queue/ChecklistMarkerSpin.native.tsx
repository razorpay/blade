import React from 'react';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { motion as spinnerMotion } from '~components/Spinner/BaseSpinner/spinnerTokens';
import { useTheme } from '~components/BladeProvider';
import getIn from '~utils/lodashButBetter/get';
import { castNativeType } from '~utils';
import { makeMotionTime } from '~utils/makeMotionTime';

/**
 * Turns the running marker at the same pace as Blade's Spinner. It holds still with reduced motion,
 * and while paused, since a folded plan keeps its steps mounted on native.
 */
const ChecklistMarkerSpin = ({
  children,
  isPaused,
}: {
  children: React.ReactNode;
  isPaused: boolean;
}): React.ReactElement => {
  const { theme } = useTheme();
  const isReducedMotion = useReducedMotion();
  const duration = castNativeType(makeMotionTime(getIn(theme.motion, spinnerMotion.duration)));
  const rotation = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${rotation.value}deg` }],
  }));

  React.useEffect(() => {
    if (isReducedMotion || isPaused) {
      cancelAnimation(rotation);
      rotation.value = 0;
      return undefined;
    }
    rotation.value = withRepeat(withTiming(360, { duration, easing: Easing.linear }), -1);
    return (): void => {
      cancelAnimation(rotation);
    };
  }, [duration, isPaused, isReducedMotion, rotation]);

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
};

export { ChecklistMarkerSpin };
