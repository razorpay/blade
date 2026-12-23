import type { ViewStyle } from 'react-native';
import type { Theme } from '~components/BladeProvider';
import { size } from '~tokens/global';

type RowStylesProps = {
  theme: Theme;
  /**
   * Whether the row is grey, because it is picked, pressed or being typed in
   */
  isHighlighted: boolean;
};

/**
 * Internal: the fill and corners every row shares
 */
const getRowStyles = ({ theme, isHighlighted }: RowStylesProps): ViewStyle => ({
  borderRadius: theme.border.radius.small,
  backgroundColor: isHighlighted ? theme.colors.interactive.background.gray.default : 'transparent',
});

/**
 * Internal: the small box at the start of a row, with its number or a pencil
 */
const getRowKeyStyles = ({ theme, isHighlighted }: RowStylesProps): ViewStyle => ({
  alignItems: 'center',
  justifyContent: 'center',
  width: size[20],
  height: size[20],
  borderRadius: theme.border.radius.xsmall,
  backgroundColor: isHighlighted
    ? theme.colors.surface.background.gray.intense
    : theme.colors.interactive.background.gray.default,
});

/**
 * Internal: the space at the end of a row, for its arrow or spinner
 */
const rowTrailingStyles: ViewStyle = {
  alignItems: 'center',
  justifyContent: 'center',
  width: size[16],
  height: size[20],
};

export { getRowKeyStyles, getRowStyles, rowTrailingStyles };
