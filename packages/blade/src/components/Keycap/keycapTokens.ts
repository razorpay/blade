import type { KeycapColor, KeycapSize } from './types';
import type { FontSize, Typography } from '~tokens/global';
import { size } from '~tokens/global/size';
import type { DotNotationSpacingStringToken } from '~utils/types';
import type { TextColors } from '~components/Typography/BaseText/types';
import type { Theme } from '~components/BladeProvider';
import type { DotNotationToken } from '~utils/lodashButBetter/get';

const keycapHeight: Record<KeycapSize, number> = {
  xsmall: size[14],
  small: size[16],
  medium: size[20],
  large: size[24],
};

// Side padding equals the gap above the label glyph, so the gap looks even on all four sides.
const keycapPaddingX: Record<KeycapSize, 1 | 2> = {
  xsmall: 1,
  small: 1,
  medium: 2,
  large: 2,
};

const keycapFontSize: Record<KeycapSize, keyof FontSize> = {
  xsmall: 25,
  small: 50,
  medium: 75,
  large: 200,
};

const keycapLineHeight: Record<KeycapSize, keyof Typography['lineHeights']> = {
  xsmall: 25,
  small: 25,
  medium: 75,
  large: 100,
};

// Space between caps, and between a cap and the "+" separator.
const keyboardShortcutGap: Record<KeycapSize, DotNotationSpacingStringToken> = {
  xsmall: 'spacing.1',
  small: 'spacing.1',
  medium: 'spacing.2',
  large: 'spacing.2',
};

const keycapColors: Record<
  KeycapColor,
  {
    background: DotNotationToken<Theme['colors']>;
    border: DotNotationToken<Theme['colors']>;
    text: TextColors;
    pressedText: TextColors;
  }
> = {
  default: {
    background: 'surface.background.gray.intense',
    border: 'surface.border.gray.normal',
    text: 'surface.text.gray.muted',
    pressedText: 'surface.text.gray.normal',
  },
  white: {
    background: 'interactive.background.staticWhite.faded',
    border: 'interactive.border.staticWhite.faded',
    text: 'surface.text.staticWhite.muted',
    pressedText: 'surface.text.staticWhite.normal',
  },
};

export {
  keycapHeight,
  keycapPaddingX,
  keycapFontSize,
  keycapLineHeight,
  keyboardShortcutGap,
  keycapColors,
};
