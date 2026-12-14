import React from 'react';
import styled from 'styled-components';
import { KeyboardShortcutKeys } from './KeyboardShortcutKeys';
import { getSpokenLabel, isApplePlatform } from './keyboardShortcutUtils';
import { keyboardShortcutGap } from './keycapTokens';
import type { KeyboardPlatform, KeyboardShortcutProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { screenReaderStyles } from '~components/VisuallyHidden/ScreenReaderStyles';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { makeAccessible } from '~utils/makeAccessible';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { useIsomorphicLayoutEffect } from '~utils/useIsomorphicLayoutEffect';
import type { BladeElementRef } from '~utils/types';

const StyledKeyboardShortcut = styled(BaseBox).attrs({ as: 'kbd' })({
  display: 'inline-flex',
  alignItems: 'center',
  verticalAlign: 'middle',
});

const SpokenLabel = styled.span(screenReaderStyles);

const _KeyboardShortcut = (
  {
    keys,
    platform = 'auto',
    pressedKeys = [],
    size = 'medium',
    color = 'default',
    testID,
    ...props
  }: KeyboardShortcutProps,
  ref: React.Ref<BladeElementRef>,
): React.ReactElement => {
  // The server has no navigator, so the first render uses Windows labels on server and client.
  // The platform is read after mount, before paint, so there is no hydration mismatch.
  const [detectedPlatform, setDetectedPlatform] = React.useState<KeyboardPlatform>('windows');
  useIsomorphicLayoutEffect(() => {
    if (platform === 'auto') {
      setDetectedPlatform(isApplePlatform() ? 'mac' : 'windows');
    }
  }, [platform]);
  const resolvedPlatform = platform === 'auto' ? detectedPlatform : platform;

  return (
    <StyledKeyboardShortcut
      ref={ref as never}
      {...metaAttribute({ name: MetaConstants.KeyboardShortcut, testID })}
      {...getStyledProps(props)}
      {...makeAnalyticsAttribute(props)}
    >
      <SpokenLabel>{getSpokenLabel(keys, resolvedPlatform)}</SpokenLabel>
      <BaseBox
        as="span"
        display="flex"
        flexDirection="row"
        alignItems="center"
        gap={keyboardShortcutGap[size]}
        {...makeAccessible({ hidden: true })}
      >
        <KeyboardShortcutKeys
          keys={keys}
          platform={resolvedPlatform}
          pressedKeys={pressedKeys}
          size={size}
          color={color}
        />
      </BaseBox>
    </StyledKeyboardShortcut>
  );
};

/**
 * KeyboardShortcut shows a combo of keys as keycaps, with Mac or Windows labels.
 * For example `['mod', 'k']` shows ⌘ K on Mac and Ctrl + K on Windows.
 *
 * Screen readers hear one label for the whole combo, for example "Command K".
 * Put `aria-keyshortcuts` on the control that the shortcut triggers, not on this component.
 *
 * ----
 *
 * #### Usage
 *
 * ```tsx
 * <KeyboardShortcut keys={['mod', 'k']} />
 * ```
 *
 * ----
 *
 * Checkout {@link https://blade.razorpay.com/?path=/docs/components-keycap-keyboardshortcut KeyboardShortcut Documentation}
 */
const KeyboardShortcut = assignWithoutSideEffects(React.forwardRef(_KeyboardShortcut), {
  displayName: 'KeyboardShortcut',
  componentId: 'KeyboardShortcut',
});

export { KeyboardShortcut };
