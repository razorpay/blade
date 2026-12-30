import type { CodeBlockProps } from './types';
import type { BaseTextProps } from '~components/Typography/BaseText/types';
import type { BaseBoxProps } from '~components/Box/BaseBox';
import type { DotNotationToken } from '~utils/lodashButBetter/get';
import type { Colors } from '~tokens/theme/theme';

type CodeBlockColor = NonNullable<CodeBlockProps['color']>;
type CodeBlockSize = NonNullable<CodeBlockProps['size']>;

const codeBlockColors: Record<
  CodeBlockColor,
  {
    background: BaseBoxProps['backgroundColor'];
    // BaseBox only takes surface, popup and interactive border tokens, so the border colour is
    // resolved from the theme and set as a style
    border: DotNotationToken<Colors>;
    title: BaseTextProps['color'];
    code: BaseTextProps['color'];
  }
> = {
  neutral: {
    background: 'surface.background.gray.subtle',
    border: 'surface.border.gray.muted',
    title: 'surface.text.gray.subtle',
    code: 'surface.text.gray.normal',
  },
  negative: {
    background: 'feedback.background.negative.subtle',
    border: 'feedback.border.negative.subtle',
    title: 'feedback.text.negative.intense',
    code: 'feedback.text.negative.intense',
  },
};

const codeBlockSpacing: Record<
  CodeBlockSize,
  { paddingY: BaseBoxProps['paddingY']; paddingX: BaseBoxProps['paddingX'] }
> = {
  small: { paddingY: 'spacing.3', paddingX: 'spacing.4' },
  medium: { paddingY: 'spacing.4', paddingX: 'spacing.5' },
};

const codeBlockTitleSize: Record<CodeBlockSize, 'xsmall' | 'small'> = {
  small: 'xsmall',
  medium: 'small',
};

/**
 * How long the copy button shows its check mark after copying
 */
const codeBlockCopiedDuration = 2000;

/**
 * How many spaces wide a tab shows, matching the 2-space indent most code and JSON use. Browsers
 * default to 8, which spreads tab-indented code far apart.
 */
const codeBlockTabSize = 2;

export {
  codeBlockColors,
  codeBlockSpacing,
  codeBlockTitleSize,
  codeBlockCopiedDuration,
  codeBlockTabSize,
};
