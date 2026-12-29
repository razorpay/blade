import { border, opacity, size } from '~tokens/global';

const RECT_WIDTH = 80;
const RECT_HEIGHT = 30;
const TEXT_BASELINE = 15;

// Padding for text inside the rectangle (4px vertical, 8px horizontal)
const PADDING_VERTICAL = 4;
const PADDING_HORIZONTAL = 8;

const X_OFFSET = 32;
const Y_OFFSET = 14.5;
const X_AXIS_TEXT_BASELINE = 24;
const X_AXIS_TEXT_BASELINE_WITH_SECONDARY_LABEL = 48;

// X-axis tick label constants
const X_AXIS_TICK_LINE_HEIGHT = 14.5;
const X_AXIS_LABEL_GAP = 4;
const X_AXIS_BOTTOM_PADDING = 8;

// Gap between tick labels and X-axis label (e.g., "Month")
const X_AXIS_LABEL_OFFSET = 8;
// Height of the X-axis label text
const X_AXIS_LABEL_HEIGHT = 16;

const MIN_WIDTH = RECT_WIDTH;
const MAX_WIDTH = 200;

// Kept as a public export. The charts themselves take their default from `useChartsColorTheme`,
// which picks the step for the colour scheme (`strong` in dark mode).
const DEFAULT_COLOR = 'data.background.categorical.blue.intense';

// On hover, every mark but the hovered one fades to this one level, in every chart (opacity.400).
const CHART_FADE_OPACITY = opacity[400];

// Legend swatches: 10px (size.10) with 4px corners (border.radius.xsmall), as on the chart marks.
const LEGEND_SWATCH_SIZE = size[10];
const LEGEND_SWATCH_RADIUS = border.radius.xsmall;
// A swatch fades top to bottom like its marks: bars and areas from full colour to 48% (opacity.600),
// the bar's own gradient.
const LEGEND_SWATCH_END_OPACITY = opacity[600];
// The tooltip sits on Blade's Tooltip surface (`utils/chartTooltipSurface`); each row starts with
// an 8px dot (size.8) in the series colour.
const TOOLTIP_DOT_SIZE = size[8];
// Lines in line and area charts: 2px (border.width.thicker), with round caps and joins.
const LINE_STROKE_WIDTH = border.width.thicker;
// The wash under a line chart's line runs from the line's colour at 18% (opacity.300) at the top to
// nothing at the bottom. The washes overlap, so the lines of a chart share the 18% equally: stacked
// at full strength they hide the lines. An area chart's fill runs from 24% (opacity.400).
const LINE_WASH_OPACITY = opacity[300];
const AREA_FILL_OPACITY = opacity[400];
const CHART_GRADIENT_END_OPACITY = opacity[0];
// The hovered point on a line or area: an 8px dot (size.8) in the surface colour with a 2px ring
// (border.width.thicker) in the series colour. The hover guide is a 1px line (border.width.thin).
const ACTIVE_DOT_RADIUS = size[8] / 2;
const ACTIVE_DOT_RING_WIDTH = border.width.thicker;
const ACTIVE_DOT_FILL_COLOR = 'surface.background.gray.intense';
const HOVER_GUIDE_WIDTH = border.width.thin;
const HOVER_GUIDE_COLOR = 'surface.text.gray.muted';

// Default fill colour for the reference band: a faint categorical blue, a subtle shaded range
// behind the bars or the trend line.
const REFERENCE_BAND_DEFAULT_COLOR = 'data.background.categorical.blue.faint';
// The band is a soft top-to-bottom fade in its colour: 80% (opacity.1000) along its upper bound,
// 24% (opacity.400) along its lower bound, like the bars and area fills.
const REFERENCE_BAND_TOP_OPACITY = opacity[1000];
const REFERENCE_BAND_BOTTOM_OPACITY = opacity[400];
// A line chart's band starts and ends on real data, so its ends only soften: over the outer half
// step at each end it eases down to 32% (opacity.500). The bar chart's band fades out completely
// over its made-up stretches past the first and last bar.
const REFERENCE_BAND_EDGE_OPACITY = opacity[500];
// The band's legend swatch: one flat step between the two ends of the fade.
const REFERENCE_BAND_FILL_OPACITY = 0.5;

// Default label for a band that declares no name. Sourced from here by *both* the legend swatch and
// the tooltip's range row: they read the name through different paths (the band layer vs `rangeMap`)
// and applying the default separately in each let them drift apart.
const REFERENCE_BAND_DEFAULT_NAME = 'Reference band';

// Stable classNames applied to the band's invisible bound lines (web) so ChartLineWrapper can find
// their rendered curves and paint the filled band between them.
const REFERENCE_BAND_LOWER_CLASS = 'blade-reference-band-lower';
const REFERENCE_BAND_UPPER_CLASS = 'blade-reference-band-upper';
// className on the <g> layer that holds the painted band path.
const REFERENCE_BAND_LAYER_CLASS = 'blade-reference-band-layer';

// No chart margin. The legend, the Y label column and the X labels end the chart, so the plot
// height is the same with and without a border.
const CHART_MARGIN = { top: 0, right: 0, bottom: 0, left: 0 };
// The X label's top sits spacing.3 under the plot. Its baseline sits one ascent lower. The
// ascent of Inter is 0.97em.
const X_LABEL_ASCENT_EM = 0.97;
// `overlap` Y labels: the Y axis width. recharts draws no axis of width 0, so it is 1px.
const OVERLAP_Y_AXIS_WIDTH = 1;
// recharts sets a Y tick label's baseline 0.355em under its tick: half of its 0.71em cap height.
const Y_LABEL_HALF_CAP_EM = 0.355;
// The cap height of Inter.
const CAP_HEIGHT_EM = 0.71;
// Horizontal bar: the Y name column is at most this share of the chart width. A longer name
// is cut with an ellipsis.
const Y_NAME_MAX_WIDTH_SHARE = 0.4;

const componentId = {
  chartLegend: 'chart-legend',
  chartXAxis: 'chart-x-axis',
  chartYAxis: 'chart-y-axis',
  chartCartesianGrid: 'chart-cartesian-grid',
  chartTooltip: 'chart-tooltip',
  chartReferenceLine: 'chart-reference-line',
  chartReferenceBand: 'chart-reference-band',
};

export {
  componentId,
  RECT_WIDTH,
  RECT_HEIGHT,
  TEXT_BASELINE,
  PADDING_VERTICAL,
  PADDING_HORIZONTAL,
  X_OFFSET,
  Y_OFFSET,
  X_AXIS_TEXT_BASELINE,
  X_AXIS_TICK_LINE_HEIGHT,
  X_AXIS_LABEL_GAP,
  X_AXIS_BOTTOM_PADDING,
  X_AXIS_LABEL_OFFSET,
  X_AXIS_LABEL_HEIGHT,
  MIN_WIDTH,
  MAX_WIDTH,
  DEFAULT_COLOR,
  CHART_FADE_OPACITY,
  LEGEND_SWATCH_SIZE,
  LEGEND_SWATCH_RADIUS,
  LEGEND_SWATCH_END_OPACITY,
  TOOLTIP_DOT_SIZE,
  LINE_STROKE_WIDTH,
  LINE_WASH_OPACITY,
  AREA_FILL_OPACITY,
  CHART_GRADIENT_END_OPACITY,
  ACTIVE_DOT_RADIUS,
  ACTIVE_DOT_RING_WIDTH,
  ACTIVE_DOT_FILL_COLOR,
  HOVER_GUIDE_WIDTH,
  HOVER_GUIDE_COLOR,
  REFERENCE_BAND_DEFAULT_COLOR,
  REFERENCE_BAND_DEFAULT_NAME,
  REFERENCE_BAND_FILL_OPACITY,
  REFERENCE_BAND_TOP_OPACITY,
  REFERENCE_BAND_BOTTOM_OPACITY,
  REFERENCE_BAND_EDGE_OPACITY,
  REFERENCE_BAND_LOWER_CLASS,
  REFERENCE_BAND_UPPER_CLASS,
  REFERENCE_BAND_LAYER_CLASS,
  X_AXIS_TEXT_BASELINE_WITH_SECONDARY_LABEL,
  CHART_MARGIN,
  X_LABEL_ASCENT_EM,
  OVERLAP_Y_AXIS_WIDTH,
  Y_LABEL_HALF_CAP_EM,
  CAP_HEIGHT_EM,
  Y_NAME_MAX_WIDTH_SHARE,
};
