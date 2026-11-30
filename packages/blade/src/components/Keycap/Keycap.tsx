import React from 'react';
import { StyledKeycap, StyledKeycapFace } from './StyledKeycap';
import { keycapColors, keycapFontSize, keycapLineHeight } from './keycapTokens';
import type { KeycapProps } from './types';
import { BaseText } from '~components/Typography/BaseText';
import { getStyledProps } from '~components/Box/styledProps';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { isAndroid, isReactNative } from '~utils';
import { throwBladeError } from '~utils/logger';
import type { BladeElementRef } from '~utils/types';

const _Keycap = (
  {
    children,
    size = 'medium',
    isPressed = false,
    color = 'default',
    testID,
    ...props
  }: KeycapProps,
  ref: React.Ref<BladeElementRef>,
): React.ReactElement => {
  if (__DEV__) {
    if (typeof children !== 'string' || !children.trim()) {
      throwBladeError({
        message: 'Text as children is required for Keycap.',
        moduleName: 'Keycap',
      });
    }
  }

  const colors = keycapColors[color];

  return (
    <StyledKeycap
      ref={ref as never}
      $size={size}
      {...metaAttribute({ name: MetaConstants.Keycap, testID })}
      {...getStyledProps(props)}
      {...makeAnalyticsAttribute(props)}
    >
      <StyledKeycapFace $size={size} $color={color} $isPressed={isPressed}>
        <BaseText
          as={isReactNative() ? undefined : 'span'}
          fontFamily="code"
          fontSize={keycapFontSize[size]}
          lineHeight={keycapLineHeight[size]}
          fontWeight="regular"
          color={isPressed ? colors.pressedText : colors.text}
          // Android's default font padding pushes the label off centre.
          style={(isAndroid() ? { includeFontPadding: false } : undefined) as never}
        >
          {children}
        </BaseText>
      </StyledKeycapFace>
    </StyledKeycap>
  );
};

/**
 * Keycap shows one keyboard key, for example `K` or `Esc`. It renders a `<kbd>` on web.
 *
 * Use `KeyboardShortcut` for a combo of keys with Mac and Windows labels.
 *
 * ----
 *
 * #### Usage
 *
 * ```tsx
 * <Text>
 *   Press <Keycap>Esc</Keycap> to close
 * </Text>
 * ```
 *
 * ----
 *
 * Checkout {@link https://blade.razorpay.com/?path=/docs/components-keycap-keycap Keycap Documentation}
 */
const Keycap = assignWithoutSideEffects(React.forwardRef(_Keycap), {
  displayName: 'Keycap',
  componentId: 'Keycap',
});

export { Keycap };
