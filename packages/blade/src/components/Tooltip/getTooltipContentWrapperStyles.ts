import type React from 'react';
import type { CSSObject } from 'styled-components';
import { castWebType, isReactNative } from '~utils';
import type { ColorSchemeNames } from '~tokens/theme/theme';
import type { Theme } from '~components/BladeProvider';

type TooltipSurface = {
  backgroundColor: string;
  borderRadius: number;
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: 'solid';
  boxShadow?: string;
  backdropFilter?: string;
};

/**
 * The surface a tooltip sits on, shared by Tooltip and the chart tooltips.
 *
 * Sizes are numbers rather than CSS strings, so styled-components, web inline styles and
 * React Native views can all use it.
 */
const getTooltipSurface = (theme: Theme, colorScheme: ColorSchemeNames): TooltipSurface => ({
  backgroundColor: theme.colors.popup.background.gray.intense,
  borderRadius: theme.border.radius.medium,
  ...(colorScheme === 'dark' && {
    borderWidth: theme.border.width.thin,
    borderColor: theme.colors.popup.border.gray.intense,
    borderStyle: 'solid' as const,
  }),
  ...(!isReactNative() && {
    boxShadow: castWebType(theme.elevation.lowRaised),
    backdropFilter: `blur(${theme.backdropBlur.high}px)`,
  }),
});

const getTooltipContentWrapperStyles = ({
  theme,
  styles,
  colorScheme,
}: {
  theme: Theme;
  styles: React.CSSProperties;
  colorScheme: ColorSchemeNames;
}): CSSObject => ({
  ...getTooltipSurface(theme, colorScheme),
  ...styles,
});

export { getTooltipContentWrapperStyles, getTooltipSurface };
export type { TooltipSurface };
