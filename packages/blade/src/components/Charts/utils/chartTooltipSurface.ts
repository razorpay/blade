import type { Theme } from '~components/BladeProvider';
import { getTooltipSurface } from '~components/Tooltip/getTooltipContentWrapperStyles';
import type { TooltipSurface } from '~components/Tooltip/getTooltipContentWrapperStyles';
import type { ColorSchemeNames } from '~tokens/theme/theme';

/**
 * The surface every chart tooltip sits on: Blade Tooltip's own surface, plus 12px padding
 * (spacing.4).
 *
 * On React Native it has no blur or shadow, so the chart shows faintly through. This differs on
 * purpose from Blade's native Tooltip, which adds an opaque backing view and a shadow.
 */
const getChartTooltipSurface = (
  theme: Theme,
  colorScheme: ColorSchemeNames,
): TooltipSurface & { padding: number } => ({
  ...getTooltipSurface(theme, colorScheme),
  padding: theme.spacing[4],
});

export { getChartTooltipSurface };
