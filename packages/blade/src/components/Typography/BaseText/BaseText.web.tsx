import React from 'react';
import type { ReactElement } from 'react';
import styled from 'styled-components';
import type { FlattenSimpleInterpolation } from 'styled-components';
import { mergeRefs } from '@mantine/hooks';
import getBaseTextStyles from './getBaseTextStyles';
import { useShimmerPaint } from './useShimmerPaint.web';
import { useShimmerContext } from '~components/Shimmer/ShimmerContext';
import type { ShimmerContextValue } from '~components/Shimmer/types';
import type { BaseTextProps, StyledBaseTextProps } from './types';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { getStyledProps, useStyledProps } from '~components/Box/styledProps';
import { makeAccessible } from '~utils/makeAccessible';
import { omitPropsFromHTML } from '~utils/omitPropsFromHTML';
import type { BladeElementRef } from '~utils/types';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';

const StyledBaseText = styled.div.withConfig({
  shouldForwardProp: omitPropsFromHTML,
  displayName: 'StyledBaseText',
})<StyledBaseTextProps>(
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
    wordBreak,
    opacity,
    textTransform,
    textWrap,
    ...props
  }) => {
    const styledPropsCSSObject = useStyledProps(props);
    return {
      ...(textWrap ? { textWrap } : {}),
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
        wordBreak,
        opacity,
        textTransform,
        theme: props.theme,
      }),
      ...styledPropsCSSObject,
    };
  },
);

/**
 * Same element as StyledBaseText, plus the shimmer paint when a <Shimmer> asks for it.
 * Kept as a separate component so text outside a <Shimmer> pays nothing for the feature.
 */
const StyledShimmerBaseText = styled(StyledBaseText)<{
  $shimmerPaint?: FlattenSimpleInterpolation;
}>`
  ${({ $shimmerPaint }) => $shimmerPaint}
`;

type ShimmerBaseTextProps = {
  shimmer: ShimmerContextValue;
  forwardedRef: React.Ref<BladeElementRef>;
  textElementProps: React.ComponentProps<typeof StyledBaseText>;
};

const ShimmerBaseText = ({
  shimmer,
  forwardedRef,
  textElementProps,
}: ShimmerBaseTextProps): ReactElement => {
  const elementRef = React.useRef<HTMLElement>(null);
  // A stable ref callback, so React does not detach and reattach the ref on every render
  const ref = React.useMemo(() => mergeRefs(elementRef, forwardedRef as React.Ref<HTMLElement>), [
    forwardedRef,
  ]);
  const shimmerPaint = useShimmerPaint(shimmer, textElementProps.color, elementRef);
  return (
    <StyledShimmerBaseText {...textElementProps} ref={ref as never} $shimmerPaint={shimmerPaint} />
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
    as,
    textAlign,
    textWrap,
    children,
    truncateAfterLines,
    wordBreak,
    opacity,
    className,
    textTransform,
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
    as,
    textAlign,
    textWrap,
    numberOfLines: truncateAfterLines,
    wordBreak,
    opacity,
    className,
    style,
    id,
    textTransform,
    ...makeAccessible(accessibilityProps),
    ...metaAttribute({ name: componentName, testID }),
    ...makeAnalyticsAttribute(styledProps),
    children,
  };

  if (shimmer?.isActive) {
    return (
      <ShimmerBaseText shimmer={shimmer} forwardedRef={ref} textElementProps={textElementProps} />
    );
  }

  return <StyledBaseText ref={ref as never} {...textElementProps} />;
};

const BaseText = React.forwardRef(_BaseText);
export { BaseText };
