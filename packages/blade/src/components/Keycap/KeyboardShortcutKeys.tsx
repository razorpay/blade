import React from 'react';
import { Keycap } from './Keycap';
import { keycapColors, keycapFontSize, keycapLineHeight } from './keycapTokens';
import { getKeyLabel, isKeyPressed, sortKeys } from './keyboardShortcutUtils';
import type { KeyboardPlatform, KeyboardShortcutProps, KeycapColor, KeycapSize } from './types';
import { BaseText } from '~components/Typography/BaseText';
import { isReactNative } from '~utils';

type KeyboardShortcutKeysProps = Pick<KeyboardShortcutProps, 'keys'> & {
  platform: KeyboardPlatform;
  pressedKeys: string[];
  size: KeycapSize;
  color: KeycapColor;
};

/**
 * The caps of a shortcut, with modifiers first in the OS order.
 * Mac shows caps side by side, Windows puts a "+" between caps.
 */
const KeyboardShortcutKeys = ({
  keys,
  platform,
  pressedKeys,
  size,
  color,
}: KeyboardShortcutKeysProps): React.ReactElement => (
  <>
    {sortKeys(keys, platform).map((key, index) => (
      <React.Fragment key={`${key}-${index}`}>
        {platform === 'windows' && index > 0 ? (
          <BaseText
            as={isReactNative() ? undefined : 'span'}
            fontFamily="code"
            fontSize={keycapFontSize[size]}
            lineHeight={keycapLineHeight[size]}
            color={keycapColors[color].text}
          >
            +
          </BaseText>
        ) : null}
        <Keycap size={size} color={color} isPressed={isKeyPressed(key, pressedKeys, platform)}>
          {getKeyLabel(key, platform).label}
        </Keycap>
      </React.Fragment>
    ))}
  </>
);

export { KeyboardShortcutKeys };
