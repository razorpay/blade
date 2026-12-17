import React from 'react';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  withTiming,
} from 'react-native-reanimated';
import { getTransitionDuration, getTransitionEasing } from '~components/Collapsible/commonStyles';
import { ChevronRightIcon } from '~components/Icons';
import { useTheme } from '~components/BladeProvider';
import { castNativeType } from '~utils';
import { makeAccessible } from '~utils/makeAccessible';

/**
 * Internal: points right when closed and turns to point down when open.
 */
const TraceChevron = ({ isExpanded }: { isExpanded: boolean }): React.ReactElement => {
  const { theme } = useTheme();
  const isReducedMotion = useReducedMotion();
  // the same timing as the content opening below it, so the two move together
  const duration = isReducedMotion ? 0 : castNativeType(getTransitionDuration(theme));
  const easing = castNativeType(getTransitionEasing(theme));

  const rotateZ = useDerivedValue(() => withTiming(isExpanded ? 90 : 0, { duration, easing }));
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotateZ: `${rotateZ.value}deg` }],
  }));

  return (
    <Animated.View style={animatedStyle} {...makeAccessible({ hidden: true })}>
      <ChevronRightIcon size="medium" color="surface.icon.gray.muted" />
    </Animated.View>
  );
};

export { TraceChevron };
