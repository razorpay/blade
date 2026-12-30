import type { SuggestionVariant } from './types';
import type { BaseTextProps } from '~components/Typography/BaseText/types';
import type { IconProps } from '~components/Icons';
import type { DotNotationToken } from '~utils/lodashButBetter/get';
import type { Colors } from '~tokens/theme/theme';
import { size } from '~tokens/global';
import type { Theme } from '~components/BladeProvider';
import getIn from '~utils/lodashButBetter/get';

type SuggestionState = 'default' | 'disabled';
type SuggestionColorToken = DotNotationToken<Colors> | 'transparent';

/**
 * Chips match Blade's Chip (size small, unselected); rows match the suggested questions that
 * ChatMessage's story used to build by hand.
 */
const suggestionColors: Record<
  SuggestionVariant,
  {
    background: Record<SuggestionState | 'hover', SuggestionColorToken>;
    border: Record<SuggestionState, SuggestionColorToken>;
    text: Record<SuggestionState, BaseTextProps['color']>;
    icon: Record<SuggestionState, IconProps['color']>;
  }
> = {
  chip: {
    background: {
      default: 'surface.background.gray.intense',
      hover: 'interactive.background.gray.faded',
      disabled: 'transparent',
    },
    border: {
      default: 'interactive.border.gray.faded',
      disabled: 'interactive.border.gray.disabled',
    },
    text: {
      default: 'interactive.text.gray.subtle',
      disabled: 'interactive.text.gray.disabled',
    },
    icon: {
      default: 'interactive.icon.gray.subtle',
      disabled: 'interactive.icon.gray.disabled',
    },
  },
  row: {
    background: {
      default: 'transparent',
      hover: 'interactive.background.gray.default',
      disabled: 'transparent',
    },
    border: {
      default: 'transparent',
      disabled: 'transparent',
    },
    text: {
      default: 'surface.text.gray.normal',
      disabled: 'interactive.text.gray.disabled',
    },
    icon: {
      default: 'interactive.icon.gray.subtle',
      disabled: 'interactive.icon.gray.disabled',
    },
  },
};

/**
 * A chip is 28px tall like a small Chip; a row's height comes from its padding and text
 */
const suggestionChipHeight = size[28];

/**
 * Width of the fade at a scrolling row's edges while more chips are hidden past it
 */
const suggestionFadeWidth = size[48];

const suggestionMotion = {
  duration: 'duration.xquick',
  easing: 'easing.standard',
} as const;

const getSuggestionColor = (theme: Theme, token: SuggestionColorToken): string =>
  token === 'transparent' ? 'transparent' : getIn(theme.colors, token);

export {
  suggestionColors,
  suggestionChipHeight,
  suggestionFadeWidth,
  suggestionMotion,
  getSuggestionColor,
};
