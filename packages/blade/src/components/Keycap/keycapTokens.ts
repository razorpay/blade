import type { KeycapColor, KeycapSize } from './types';
import type { FontSize, Typography } from '~tokens/global';
import { size } from '~tokens/global/size';
import { spacing } from '~tokens/global/spacing';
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

// Side padding in px. It is close to the gap above a capital letter, so the gap looks even on all four sides.
// Blade has no 6px spacing token, so large uses the 6px size token.
const keycapPaddingX: Record<KeycapSize, number> = {
  xsmall: spacing[1],
  small: spacing[1],
  medium: spacing[2],
  large: size[6],
};

const keycapFontSize: Record<KeycapSize, keyof FontSize> = {
  xsmall: 25,
  small: 50,
  medium: 75,
  large: 100,
};

// Key symbols draw in the system font, not the code font: the code font draws them small and thin,
// and its ⌫ has an oversized cross. In the system font they match a capital letter at the letter size.
const keycapSymbols = ['⌘', '⇧', '⌥', '⌃', '↵', '⌫', '↑', '↓', '←', '→'] as const;
type KeycapSymbol = typeof keycapSymbols[number];

// Moves the label down, in px, so a capital letter or digit has the same gap above and below on the face.
// The line box alone puts capitals high. Measured on web with the code font (Menlo), rounded to 0.5px.
const keycapLabelOffset: Record<KeycapSize, number> = {
  xsmall: 0,
  small: 0.5,
  medium: 1,
  large: 0,
};

// Each symbol sits at its own height in the system font, so each gets its own offset, in px.
// A negative value moves the symbol up. Measured on web, rounded to 0.5px.
const keycapSymbolOffset: Record<KeycapSymbol, Record<KeycapSize, number>> = {
  '⌘': { xsmall: 0, small: -0.5, medium: -0.5, large: 0 },
  '⇧': { xsmall: 0, small: -0.5, medium: -0.5, large: 0 },
  '⌥': { xsmall: 0, small: -0.5, medium: -0.5, large: 0 },
  '⌃': { xsmall: 1.5, small: 1, medium: 2, large: 2.5 },
  '↵': { xsmall: 1, small: 0.5, medium: 1, large: 1.5 },
  '⌫': { xsmall: 0, small: -0.5, medium: -0.5, large: 0 },
  '↑': { xsmall: 0, small: -0.5, medium: -0.5, large: 0 },
  '↓': { xsmall: 0, small: -0.5, medium: -0.5, large: 0 },
  '←': { xsmall: 0, small: -0.5, medium: -0.5, large: 0 },
  '→': { xsmall: 0, small: -0.5, medium: -0.5, large: 0 },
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
    text: 'surface.text.staticWhite.subtle',
    pressedText: 'surface.text.staticWhite.normal',
  },
};

const isKeycapSymbol = (label: string): label is KeycapSymbol =>
  (keycapSymbols as readonly string[]).includes(label);

export {
  keycapHeight,
  keycapPaddingX,
  keycapFontSize,
  keycapLabelOffset,
  keycapSymbolOffset,
  isKeycapSymbol,
  keycapLineHeight,
  keyboardShortcutGap,
  keycapColors,
};
