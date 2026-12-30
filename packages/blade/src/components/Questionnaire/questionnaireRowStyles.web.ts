import styled from 'styled-components';
import type { CSSObject } from 'styled-components';
import type { Theme } from '~components/BladeProvider';
import { size } from '~tokens/global';
import { castWebType } from '~utils';
import { makeBorderSize } from '~utils/makeBorderSize';
import { makeMotionTime } from '~utils/makeMotionTime';
import { makeSize } from '~utils/makeSize';
import { makeSpace } from '~utils/makeSpace';

/**
 * Internal: the small square before a row's text
 */
const StyledRowKey = styled.span(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: makeSize(size[20]),
  height: makeSize(size[20]),
  borderRadius: makeBorderSize(theme.border.radius.xsmall),
  backgroundColor: theme.colors.interactive.background.gray.default,
}));

/**
 * Internal: the end of a row, for its arrow or spinner. It keeps its place while empty, so the text
 * beside it doesn't move.
 */
const StyledRowTrailing = styled.span({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: makeSize(size[16]),
  height: makeSize(size[20]),
});

/**
 * Internal: the grey fill of a row that is picked, hovered or focused
 */
const getHighlightedRowStyles = (theme: Theme): CSSObject => ({
  backgroundColor: theme.colors.interactive.background.gray.default,
  [`${StyledRowKey}`]: { backgroundColor: theme.colors.surface.background.gray.intense },
});

/**
 * Internal: what every row shares, whether it is pressed, ticked or written in
 */
const getRowStyles = ({
  theme,
  isSelected,
  isDisabled,
}: {
  theme: Theme;
  isSelected: boolean;
  isDisabled: boolean;
}): CSSObject => ({
  display: 'flex',
  alignItems: 'flex-start',
  width: '100%',
  boxSizing: 'border-box',
  margin: 0,
  padding: makeSpace(theme.spacing[3]),
  borderRadius: makeBorderSize(theme.border.radius.small),
  backgroundColor: 'transparent',
  transitionProperty: 'background-color',
  transitionDuration: castWebType(makeMotionTime(theme.motion.duration.xquick)),
  transitionTimingFunction: castWebType(theme.motion.easing.standard),
  ...(isSelected && getHighlightedRowStyles(theme)),
  ...(!isDisabled && { '&:hover': getHighlightedRowStyles(theme) }),
});

export { StyledRowKey, StyledRowTrailing, getHighlightedRowStyles, getRowStyles };
