import type { Theme } from '~components/BladeProvider';
import { minHeight as buttonMinHeight } from '~components/Button/BaseButton/buttonTokens';
import { inputDropdownButtonPadding } from '~components/Input/BaseInput/baseInputTokens';

type ChatInputCompactButtonSize = 'small' | 'xsmall';

/**
 * Layout of the one-row bar (`variant="compact"` or `"floating"`): the paperclip or "+", mic and Send sit inline with the
 * text, in BaseInput's leading and trailing slots, centred on the line of text. As the text area grows
 * they stay on the bottom row (BaseInput `visualsAlignment="bottom"`), until the text needs a
 * second line and the input opens into the full layout.
 *
 * Everything comes from `rowHeight` and `buttonSize` (see `chatInputCompactRow`): the line of
 * text is centred in the row, and the buttons sit as far from the side edges as from the top and
 * bottom. A 56 px row with 32 px buttons gives 18 px around the text and 12 px around the buttons;
 * a 44 px row with 28 px buttons gives 12 px and 8 px.
 *
 * BaseInput pads its slots itself: the leading slot gets `spacing.2` on the left and
 * `spacing[inputDropdownButtonPadding.medium]` above and below, the trailing slot gets `spacing.4`
 * on the right. The values below account for that padding.
 */
const getChatInputCompactLayout = (
  theme: Theme,
  {
    rowHeight,
    buttonSize,
    trailingButtonCount = 1,
  }: {
    /**
     * Height of the one-row bar, inside its border
     */
    rowHeight: number;
    /**
     * Size of the paperclip or "+", mic and Send in the row
     */
    buttonSize: ChatInputCompactButtonSize;
    /**
     * Buttons on the right: Send, and the paperclip and the mic when they show
     */
    trailingButtonCount?: number;
  },
): {
  buttonSize: ChatInputCompactButtonSize;
  textAreaPadding: number;
  singleRowHeight: number;
  leadingPaddingLeft: number;
  leadingMarginRight: number;
  leadingBottomInset: number;
  trailingMarginLeft: number;
  trailingMarginRight: number;
  trailingBottomInset: number;
  textStartWithLeading: number;
  textEndBeforeTrailing: number;
} => {
  const lineHeight = theme.typography.lineHeights[100];
  const buttonHeight = buttonMinHeight[buttonSize];
  // one line of text, centred in the row
  const textAreaPadding = (rowHeight - lineHeight) / 2;
  // the buttons are centred too, and sit as far from the side edges as from the top and bottom
  const edgeInset = (rowHeight - buttonHeight) / 2;
  // Figma: an 8 px gap between the buttons and the text
  const gapToText = theme.spacing[3];
  const leadingSlotPaddingLeft = theme.spacing[2];
  const leadingSlotPaddingY = theme.spacing[inputDropdownButtonPadding.medium];
  const trailingSlotPaddingRight = theme.spacing[4];

  const leadingPaddingLeft = edgeInset - leadingSlotPaddingLeft;
  const textStartWithLeading = edgeInset + buttonHeight + gapToText;
  // the buttons on the right sit side by side, 8 px apart
  const trailingWidth =
    buttonHeight * trailingButtonCount + theme.spacing[3] * (trailingButtonCount - 1);
  const textEndBeforeTrailing = edgeInset + trailingWidth + gapToText;

  return {
    buttonSize,
    textAreaPadding,
    singleRowHeight: rowHeight,
    leadingPaddingLeft,
    // pull the text area in so the text starts 8 px after the "+"
    leadingMarginRight:
      textStartWithLeading -
      (leadingSlotPaddingLeft + leadingPaddingLeft + buttonHeight) -
      textAreaPadding,
    leadingBottomInset: Math.max(0, edgeInset - leadingSlotPaddingY),
    // BaseInput gives the trailing slot 12 px on the right, and the text has its own padding;
    // the design wants `gapToText` before Send and `edgeInset` after it
    trailingMarginLeft: gapToText - textAreaPadding,
    trailingMarginRight: edgeInset - trailingSlotPaddingRight,
    trailingBottomInset: Math.max(0, edgeInset),
    textStartWithLeading,
    textEndBeforeTrailing,
  };
};

export { getChatInputCompactLayout };
