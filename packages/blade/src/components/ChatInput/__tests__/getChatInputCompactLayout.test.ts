import { getChatInputCompactLayout } from '../getChatInputCompactLayout';
import { chatInputCompactRow } from '../chatInputTokens';
import { bladeTheme } from '~tokens/theme';

const theme = {
  ...bladeTheme,
  colors: bladeTheme.colors.onLight,
  typography: bladeTheme.typography.onDesktop,
} as never;

describe('getChatInputCompactLayout', () => {
  it('keeps variant="compact" at 44 px with 28 px buttons, and makes the floating bar 56 px with 32 px', () => {
    expect(chatInputCompactRow.default).toEqual({ height: 44, buttonSize: 'xsmall' });
    expect(chatInputCompactRow.floating).toEqual({ height: 56, buttonSize: 'small' });
  });

  it('centres one 20 px line and the 32 px buttons in a 56 px row', () => {
    const layout = getChatInputCompactLayout(theme, { rowHeight: 56, buttonSize: 'small' });
    expect(layout.singleRowHeight).toBe(56);
    expect(layout.buttonSize).toBe('small');
    // (56 - 20) / 2
    expect(layout.textAreaPadding).toBe(18);
    // the buttons sit 12 px from the top, bottom and side edges; the trailing slot has no padding
    // of its own below
    expect(layout.trailingBottomInset).toBe(12);
    // the leading slot already has 4 px above and below
    expect(layout.leadingBottomInset).toBe(8);
    // 12 px to the "+", the 32 px "+", then 8 px to the text
    expect(layout.textStartWithLeading).toBe(52);
    expect(layout.textEndBeforeTrailing).toBe(52);
  });

  it('places the mic and Send side by side, 8 px apart', () => {
    const layout = getChatInputCompactLayout(theme, {
      rowHeight: 56,
      buttonSize: 'small',
      trailingButtonCount: 2,
    });
    // 12 + 32 + 8 + 32 + 8
    expect(layout.textEndBeforeTrailing).toBe(92);
  });

  it('places the paperclip, the mic and Send side by side, 8 px apart', () => {
    const layout = getChatInputCompactLayout(theme, {
      rowHeight: 56,
      buttonSize: 'small',
      trailingButtonCount: 3,
    });
    // 12 + 32 + 8 + 32 + 8 + 32 + 8
    expect(layout.textEndBeforeTrailing).toBe(132);
  });

  it('gives the 44 px row of variant="compact" exactly as before', () => {
    const layout = getChatInputCompactLayout(theme, { rowHeight: 44, buttonSize: 'xsmall' });
    expect(layout).toEqual({
      buttonSize: 'xsmall',
      textAreaPadding: 12,
      singleRowHeight: 44,
      leadingPaddingLeft: 4,
      leadingMarginRight: -4,
      leadingBottomInset: 4,
      trailingMarginLeft: -4,
      trailingMarginRight: -4,
      trailingBottomInset: 8,
      textStartWithLeading: 44,
      textEndBeforeTrailing: 44,
    });
  });
});
