import { sanitizeBandKey } from '../utils/referenceBandUtils';
import { border, opacity, size, spacing } from '~tokens/global';

// One corner radius for every bar, at its value end only (border.radius.xsmall, 4px).
const BAR_CHART_CORNER_RADIUS = border.radius.xsmall;
// The gap wherever two bars touch: grouped bars and stacked segments (spacing.2, 4px).
const BAR_GAP = spacing[2];
// The widest a bar gets: 16px for a column, 20px for a horizontal bar (size.16, size.20).
const BAR_MAX_SIZE = size[16];
const HORIZONTAL_BAR_MAX_SIZE = size[20];
// A bar runs from its full colour at the value end to this opacity at its base: 48% for a column
// (opacity.600), 56% for a horizontal bar (opacity.700).
const BAR_BASE_OPACITY = opacity[600];
const HORIZONTAL_BAR_BASE_OPACITY = opacity[700];
const ANIMATION_TIME_OFFEST = 200;

// Opacity of the shaded column drawn behind the hovered category while a per-bar reference band is
// revealed. Keeps the column readable without competing with the bars sitting on top of it.
const BAND_HIGHLIGHT_OPACITY = 0.7;

// Default label for a bar's own range when `rangeName` is omitted. Read by both the legend swatch
// and the tooltip's range row — they reach the name by different routes (the band layer vs
// `rangeMap`), so the default has to live in one place or the two surfaces disagree.
const BAR_RANGE_DEFAULT_NAME = 'Industry range';

const componentIds = {
  chartBar: 'ChartBar',
};

/**
 * Stable className on a bar series' rendered group, so the reference-band layer can find *that*
 * series' bars by dataKey. Index-based lookup would break the moment a series is toggled off in the
 * legend, since a hidden bar renders no group at all.
 *
 * Shares `sanitizeBandKey` with the bound series' classNames rather than re-implementing it: both
 * are derived from the same dataKey, so two sanitizers drifting apart would point the band layer at
 * a different series than the one it read its bounds from.
 */
const barSeriesClass = (dataKey: string): string => `blade-bar-series-${sanitizeBandKey(dataKey)}`;

export {
  componentIds,
  barSeriesClass,
  BAR_CHART_CORNER_RADIUS,
  BAR_GAP,
  BAR_MAX_SIZE,
  HORIZONTAL_BAR_MAX_SIZE,
  BAR_BASE_OPACITY,
  HORIZONTAL_BAR_BASE_OPACITY,
  ANIMATION_TIME_OFFEST,
  BAND_HIGHLIGHT_OPACITY,
  BAR_RANGE_DEFAULT_NAME,
};
