import React from 'react';
import { Platform } from 'react-native';
import { KeyboardShortcutKeys } from './KeyboardShortcutKeys';
import { getSpokenLabel } from './keyboardShortcutUtils';
import { keyboardShortcutGap } from './keycapTokens';
import type { KeyboardShortcutProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { makeAccessible } from '~utils/makeAccessible';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import type { BladeElementRef } from '~utils/types';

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
  // iOS gets Mac labels, Android gets Windows labels.
  const autoPlatform = Platform.OS === 'ios' ? 'mac' : 'windows';
  const resolvedPlatform = platform === 'auto' ? autoPlatform : platform;

  return (
    <BaseBox
      ref={ref as never}
      display="flex"
      flexDirection="row"
      alignItems="center"
      alignSelf="flex-start"
      gap={keyboardShortcutGap[size]}
      // One accessible element with one spoken label. The caps inside are not read.
      {...makeAccessible({ label: getSpokenLabel(keys, resolvedPlatform) })}
      {...metaAttribute({ name: MetaConstants.KeyboardShortcut, testID })}
      {...getStyledProps(props)}
      {...makeAnalyticsAttribute(props)}
    >
      <KeyboardShortcutKeys
        keys={keys}
        platform={resolvedPlatform}
        pressedKeys={pressedKeys}
        size={size}
        color={color}
      />
    </BaseBox>
  );
};

/**
 * KeyboardShortcut shows a combo of keys as keycaps, with Mac or Windows labels.
 * For example `['mod', 'k']` shows ⌘ K on iOS and Ctrl + K on Android.
 *
 * Screen readers hear one label for the whole combo, for example "Command K".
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
