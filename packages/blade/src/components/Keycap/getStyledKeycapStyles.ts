import type { CSSObject } from 'styled-components';
import { keycapColors, keycapHeight, keycapPaddingX } from './keycapTokens';
import type { KeycapColor, KeycapSize } from './types';
import type { Theme } from '~components/BladeProvider';
import getIn from '~utils/lodashButBetter/get';
import { makeBorderSize } from '~utils/makeBorderSize';
import { makeSize } from '~utils/makeSize';
import { makeSpace } from '~utils/makeSpace';

type StyledKeycapProps = {
  $size: KeycapSize;
  theme: Theme;
};

type StyledKeycapFaceProps = StyledKeycapProps & {
  $color: KeycapColor;
  $isPressed: boolean;
  $isSymbol: boolean;
};

// The outer box keeps the full height, so a pressed key does not move the content around it.
const getStyledKeycapStyles = ({ $size }: StyledKeycapProps): CSSObject => ({
  flexDirection: 'column',
  justifyContent: 'flex-end',
  height: makeSize(keycapHeight[$size]),
});

// The face sits on the bottom of the outer box. When pressed, it loses 1px of height
// and 1px of bottom edge, so the top and the label move down by 1px.
const getStyledKeycapFaceStyles = ({
  theme,
  $size,
  $color,
  $isPressed,
  $isSymbol,
}: StyledKeycapFaceProps): CSSObject => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  height: makeSize(keycapHeight[$size] - ($isPressed ? 1 : 0)),
  minWidth: makeSize(keycapHeight[$size]),
  // A symbol in the system font is wider than a code font letter, so a symbol key gets
  // a fixed square width and no side padding. Then it is exactly as wide as it is tall, like K.
  ...($isSymbol
    ? { width: makeSize(keycapHeight[$size]), paddingLeft: 0, paddingRight: 0 }
    : {
        paddingLeft: makeSpace(keycapPaddingX[$size]),
        paddingRight: makeSpace(keycapPaddingX[$size]),
      }),
  backgroundColor: getIn(theme.colors, keycapColors[$color].background),
  borderColor: getIn(theme.colors, keycapColors[$color].border),
  borderStyle: 'solid',
  borderWidth: makeBorderSize(theme.border.width.thin),
  borderBottomWidth: makeBorderSize(
    $isPressed ? theme.border.width.thin : theme.border.width.thicker,
  ),
  borderRadius: makeBorderSize(theme.border.radius.xsmall),
});

export { getStyledKeycapStyles, getStyledKeycapFaceStyles };
export type { StyledKeycapProps, StyledKeycapFaceProps };
