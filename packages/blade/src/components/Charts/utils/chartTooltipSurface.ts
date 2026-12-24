import type { Theme } from '~components/BladeProvider';
import type { ColorSchemeNames } from '~tokens/theme/theme';
import { castWebType, isReactNative } from '~utils';

type ChartTooltipSurface = {
  backgroundColor: string;
  borderRadius: number;
  padding: number;
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: 'solid';
  boxShadow?: string;
  backdropFilter?: string;
};

/**
 * The surface every chart tooltip sits on: the same one as Blade's Tooltip
 * (`getTooltipContentWrapperStyles`). `popup.background.gray.intense`, 12px corners
 * (border.radius.medium) and 12px padding (spacing.4); in dark mode a 1px
 * `popup.border.gray.intense` border separates it from a dark card. On web it also takes the
 * Tooltip's `elevation.lowRaised` shadow and background blur.
 *
 * On React Native it has no blur or shadow, so the chart shows faintly through. This differs on
 * purpose from Blade's native Tooltip, which adds an opaque backing view and a shadow.
 *
 * Numbers rather than CSS strings, so web inline styles and React Native views can both use it.
 */
const getChartTooltipSurface = (
  theme: Theme,
  colorScheme: ColorSchemeNames,
): ChartTooltipSurface => ({
  backgroundColor: theme.colors.popup.background.gray.intense,
  borderRadius: theme.border.radius.medium,
  padding: theme.spacing[4],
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

export { getChartTooltipSurface };
