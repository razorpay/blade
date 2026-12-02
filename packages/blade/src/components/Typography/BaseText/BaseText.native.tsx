import React from 'react';
import type { ReactElement } from 'react';
import styled from 'styled-components/native';
import Animated from 'react-native-reanimated';
import getBaseTextStyles from './getBaseTextStyles';
import { useShimmerPaint } from './useShimmerPaint.native';
import { useShimmerContext } from '~components/Shimmer/ShimmerContext';
import type { ShimmerContextValue } from '~components/Shimmer/types';
import type { BaseTextProps, StyledBaseTextProps } from './types';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { getStyledProps, useStyledProps } from '~components/Box/styledProps';
import { makeAccessible } from '~utils/makeAccessible';
import type { BladeElementRef } from '~utils/types';

const StyledBaseText = styled.Text<StyledBaseTextProps>(
  ({
    color,
    fontFamily,
    fontSize,
    fontWeight,
    fontStyle,
    textDecorationLine,
    numberOfLines,
    lineHeight,
    letterSpacing,
    textAlign,
    textTransform,
    as,
    opacity,
    ...props
  }) => {
    const styledPropsCSSObject = useStyledProps(props);

    return {
      ...getBaseTextStyles({
        color,
        fontFamily,
        fontSize,
        fontWeight,
        fontStyle,
        textDecorationLine,
        numberOfLines,
        lineHeight,
        letterSpacing,
        textAlign,
        opacity,
        textTransform,
        theme: props.theme,
      }),
      ...styledPropsCSSObject,
    };
  },
);

// createAnimatedComponent drops the styled component's prop types, so keep the original ones
const AnimatedStyledBaseText = (Animated.createAnimatedComponent(
  StyledBaseText,
) as unknown) as typeof StyledBaseText;

type ShimmerBaseTextProps = {
  shimmer: ShimmerContextValue;
  forwardedRef: React.Ref<BladeElementRef>;
  textElementProps: React.ComponentProps<typeof StyledBaseText>;
};

/**
 * Same text as StyledBaseText, plus the shimmer pulse when a <Shimmer> asks for it.
 * Kept as a separate component so text outside a <Shimmer> pays nothing for the feature.
 */
const ShimmerBaseText = ({
  shimmer,
  forwardedRef,
  textElementProps,
}: ShimmerBaseTextProps): ReactElement => {
  const pulseStyle = useShimmerPaint(shimmer, textElementProps.opacity);
  return (
    <AnimatedStyledBaseText
      {...textElementProps}
      ref={forwardedRef as never}
      style={[textElementProps.style, pulseStyle] as never}
    />
  );
};

const _BaseText: React.ForwardRefRenderFunction<BladeElementRef, BaseTextProps> = (
  {
    id,
    color,
    fontFamily,
    fontSize,
    fontWeight,
    fontStyle,
    textDecorationLine,
    lineHeight,
    letterSpacing,
    textAlign,
    children,
    truncateAfterLines,
    textTransform,
    opacity,
    className,
    style,
    accessibilityProps = {},
    componentName = MetaConstants.BaseText,
    testID,
    ...styledProps
  },
  ref,
): ReactElement => {
  const shimmer = useShimmerContext();
  const textElementProps = {
    ...getStyledProps(styledProps),
    color,
    fontFamily,
    fontSize,
    fontWeight,
    fontStyle,
    textDecorationLine,
    lineHeight,
    letterSpacing,
    as: undefined,
    textAlign,
    numberOfLines: truncateAfterLines,
    opacity,
    className,
    style,
    id,
    textTransform,
    ...makeAccessible(accessibilityProps),
    ...metaAttribute({ name: componentName, testID }),
    children,
  };

  if (shimmer?.isActive) {
    return (
      <ShimmerBaseText shimmer={shimmer} forwardedRef={ref} textElementProps={textElementProps} />
    );
  }

  return <StyledBaseText ref={ref} {...textElementProps} />;
};

const BaseText = React.forwardRef(_BaseText);

export { BaseText };
