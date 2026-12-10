import type {
  XAxisProps as RechartsXAxisProps,
  YAxisProps as RechartsYAxisProps,
  CartesianGridProps as RechartsCartesianGridProps,
  Tooltip as RechartsTooltip,
  Legend as RechartsLegend,
  ReferenceLineProps as RechartsReferenceLineProps,
} from 'recharts';
import type { Props as RechartsLabelProps } from 'recharts/types/component/Label';
import type { ComponentProps } from 'react';
import type { ChartValueFormat } from '../utils/chartValueFormat';
import type {
  DataColorCategories,
  DataCategoricalEmphasis,
  DataSequentialEmphasis,
} from '~tokens/theme/theme';

type ChartReferenceLineProps = {
  /**
   * The y-coordinate of the reference line.
   */
  y?: RechartsReferenceLineProps['y'];
  /**
   * The x-coordinate  of the reference line.
   */
  x?: RechartsReferenceLineProps['x'];
  /**
   * The label of the reference line.
   */
  label: string;
};

type ChartReferenceBandProps = {
  /**
   * The data key for the lower (minimum) bound of the range.
   * Each data row should hold a numeric value at this key.
   */
  lowerDataKey: string;
  /**
   * The data key for the upper (maximum) bound of the range.
   * Each data row should hold a numeric value at this key.
   */
  upperDataKey: string;
  /**
   * The label shown for the range in the legend.
   * @default 'Reference band'
   */
  name?: string;
  /**
   * The fill color of the range band.
   * @default 'data.background.categorical.blue.faint'
   */
  color?: ChartsCategoricalColorToken | ChartSequentialColorToken;
  /**
   * Whether to show a legend entry for the range.
   * @default true
   */
  showLegend?: boolean;
};

type ChartXAxisProps = Omit<RechartsXAxisProps, 'tick' | 'label' | 'dataKey' | 'stroke'> & {
  /**
   * The label of the x-axis.
   */
  label?: string;
  /**
   * The data key of the x-axis.
   */
  dataKey?: string;
  /**
   * Optional secondary data key for multi-line X-axis labels.
   * When provided, the X-axis will display two lines of text:
   * - Primary label (from dataKey)
   * - Secondary label (from secondaryDataKey)
   *
   * @example
   * // Data: [{ date: 'Jan', year: '2024' }, { date: 'Feb', year: '2024' }]
   * <ChartXAxis dataKey="date" secondaryDataKey="year" />
   * // Renders:
   * //   Jan        Feb
   * //  2024       2024
   */
  secondaryDataKey?: string;
  /**
   * Which X labels show: 0 shows each label, 1 shows every 2nd label, and so on. When it is set,
   * the chart shows the labels it picks and does not thin them. When two of them meet, each
   * label goes on up to 2 lines, with an ellipsis only when a line still does not fit. When it
   * is not set, no two labels overlap. A line or area chart thins its labels. A bar chart shows each label on one
   * line when all fit. Else it puts each label on up to 2 lines, and ends a second line that is
   * still too wide with an ellipsis. The full name shows in the tooltip. Only when a bar is
   * narrower than about 4 characters does a bar chart thin its labels.
   * @example
   * // Data: [{ date: 'Jan', year: '2024' }, { date: 'Feb', year: '2024' }]
   * <ChartXAxis dataKey="date" interval={1} />
   * // Renders:
   * //   Jan
   * //   Feb
   *
   * note: if you can't  see all labels in case of large labels. try setting interval 0
   */
  interval?: number;
  /**
   * Custom formatter function to transform tick values before display.
   * Useful for formatting timestamps, currencies, or other numeric values.
   *
   * @param value - The raw tick value from the data
   * @param index - The index of the tick
   * @returns The formatted string to display. An empty string hides the label. With no
   * `interval`, the chart thins the labels by their formatted width, and never shows a label
   * that this function leaves empty.
   *
   * @example
   * // Format timestamp to readable date
   * <ChartXAxis
   *   dataKey="timestamp"
   *   tickFormatter={(value) => new Date(value).toLocaleDateString()}
   * />
   *
   * @example
   * // Format currency values
   * <ChartXAxis
   *   dataKey="amount"
   *   tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`}
   * />
   */
  tickFormatter?: (value: string, index: number) => string;
};
type ChartYAxisProps = Omit<RechartsYAxisProps, 'tick' | 'label' | 'dataKey' | 'stroke'> & {
  /**
   * The label of the y-axis.
   */
  label?: string;
  /**
   * The data key of the y-axis.
   */
  dataKey?: string;
  /**
   * Where the Y labels sit. Web only: the native charts ignore it.
   * - `left`: a column left of the plot. The column is as wide as the widest label plus
   *   `spacing.3`, with no fixed gutter. The widest label starts at the left edge of the chart.
   *   Labels align towards the axis, with tabular digits.
   * - `right`: a column right of the plot, as `left` but mirrored. Each label is centred on its
   *   gridline. The gridlines end `spacing.3` before the column. The bottom label hides when it
   *   meets an X label.
   * - `overlap`: inside the plot, from its left edge, just below each gridline, with a halo in the
   *   surface colour. The bottom label is not drawn. The chart then has no border by default.
   *   With `showBorder` set to true on `ChartCartesianGrid`, it shows as `left`.
   *
   * A bar chart shows `overlap` as `left`: the bars start at the left edge of the plot and would
   * hide the labels. So `overlap` is for line and area charts. A bar chart with
   * `layout="vertical"` always takes `left`: its category names sit in a column as wide as the
   * widest name plus `spacing.3`.
   *
   * `labelPosition` sets recharts' `orientation` and `mirror`. When `labelPosition` is set, it
   * wins over `orientation` and `mirror` on the same axis, and a development warning shows. When
   * it is not set, `orientation` and `mirror` apply as in recharts.
   * @default 'left'
   */
  labelPosition?: ChartYLabelPosition;
  /**
   * Hides the Y labels, as recharts' `hide`. The chart keeps no label column, so the plot takes
   * the full width. The gridlines and the tooltip stay. A chart with no other shown axis has no
   * border by default. It works with each `labelPosition`. Web only: the native charts ignore
   * it.
   * @default false
   * @example
   * <ChartYAxis hide />
   */
  hide?: boolean;
};

type Layout = 'horizontal' | 'vertical';

/**
 * Where the Y labels sit.
 * - `left`: in a column left of the plot, as wide as the widest label plus a gap.
 * - `right`: in a column right of the plot, as wide as the widest label plus a gap. Each label is
 *   centred on its gridline.
 * - `overlap`: inside the plot, from its left edge, just below their gridline, with a halo.
 */
type ChartYLabelPosition = 'left' | 'right' | 'overlap';

/** The Y label position after the wrapper resolves it: `overlap` with a border, or on a bar chart, is `left`. */
type ChartResolvedYLabelPosition = ChartYLabelPosition;

/** The stroke style of a ChartLine. The legend draws the line swatch in it. */
type ChartLineStrokeStyle = 'solid' | 'dashed' | 'dotted';

/** The stroke width of the gridlines. `thin` is `border.width.thin`, `thinner` is `border.width.thinner`. */
type ChartGridlineWidth = 'thin' | 'thinner';

/** Where the legend sits. */
type ChartLegendPlacement = 'top' | 'bottom';

/** Where the donut legend sits. `left` and `right` put it beside the ring, in a column. */
type ChartDonutLegendPlacement = ChartLegendPlacement | 'left' | 'right';

/** The gap between the legend and the chart: a Blade spacing token from `spacing.3` to `spacing.8`. */
type ChartLegendGap =
  | 'spacing.3'
  | 'spacing.4'
  | 'spacing.5'
  | 'spacing.6'
  | 'spacing.7'
  | 'spacing.8';

/**
 * The wrapper props of ChartLineWrapper, ChartAreaWrapper and ChartBarWrapper that are not part of
 * a child. The display options sit on the children: `ChartCartesianGrid`
 * (`horizontal`, `lineWidth`, `showBorder`), `ChartYAxis` (`labelPosition`) and `ChartLegend`
 * (`placement`, `gap`). Web only: the native charts ignore them.
 */
type ChartWrapperDisplayProps = {
  /**
   * The value format of the chart, in en-IN. ChartYAxis, and ChartXAxis with `type="number"`,
   * write their ticks compact (₹1.5L, 1.5K, 12.5%) and ChartTooltip writes values in full
   * (₹1,23,450.00, 1,23,450, 12.5%), unless they get their own `tickFormatter` or `formatter`.
   * `currency` is INR only. With `count` and whole-number data, the value axis has whole ticks
   * only, unless it sets its own `allowDecimals`. Web only: the native charts, their tooltip and
   * their `onActivePointChange` readout ignore it.
   */
  valueFormat?: ChartValueFormat;
};
type Align = 'left' | 'right';
type ChartName = 'bar' | 'donut' | 'line' | 'area' | 'sankey' | 'funnel';
type DataColorMapping = Record<
  string,
  {
    colorToken: ChartsCategoricalColorToken | ChartSequentialColorToken;
    isCustomColor: boolean;
  }
>;

type ChartTooltipProps = ComponentProps<typeof RechartsTooltip>;
type ChartLegendProps = ComponentProps<typeof RechartsLegend> & {
  layout?: Layout;
  align?: Align;
  /**
   * Where the legend sits. Web only: the native charts ignore it.
   * - `top`: above the chart, left-aligned. On a donut, centred over the ring.
   * - `bottom`: below the chart, centred.
   * - `left` and `right`: donut only. The legend sits beside the ring, in a column. The ring and
   *   the legend are one group, centred in the box. On a line, area or bar chart, they show as
   *   `bottom`, and a development warning shows.
   *
   * A legend with `layout="vertical"` stays at the side.
   *
   * `placement` sets recharts' `verticalAlign`. When `placement` is set, it wins over
   * `verticalAlign`, and a development warning shows when both are set. When it is not set,
   * `verticalAlign` applies as in recharts. On a donut, `left` and `right` also win over `align`.
   * @default 'bottom'
   */
  placement?: ChartLegendPlacement | ChartDonutLegendPlacement;
  /**
   * The gap between the legend and the nearest chart element. On a donut, the gap between the
   * ring and the legend. Web only: the native charts ignore it.
   * @default 'spacing.5'
   */
  gap?: ChartLegendGap;
  /**
   * Array of dataKeys that are currently selected.
   * When provided, the component is in controlled mode.
   */
  selectedDataKeys?: string[];
  /**
   * Default selected dataKeys for uncontrolled mode.
   * If not provided, all dataKeys are selected by default.
   */
  defaultSelectedDataKeys?: string[];
  /**
   * Callback fired when the selection changes.
   * Provides the dataKey of the clicked legend item and the new selected dataKeys array.
   */
  onSelectedDataKeysChange?: ({
    dataKey,
    selectedKeysArray,
  }: {
    dataKey: string;
    selectedKeysArray: string[];
  }) => void;
};

type ChartCartesianGridProps = Omit<
  RechartsCartesianGridProps,
  'strokeDasharray' | 'verticalFill' | 'horizontalFill'
> & {
  /**
   * The stroke width of the gridlines and of the border (`showBorder`): `thin`
   * (`border.width.thin`, 1px) or `thinner` (`border.width.thinner`, 0.5px). Web only: the native
   * charts ignore it.
   *
   * `lineWidth` sets recharts' `strokeWidth`. When `lineWidth` is set, it wins over `strokeWidth`,
   * and a development warning shows when both are set. When it is not set, `strokeWidth` applies,
   * else `thinner`.
   * @default 'thinner'
   */
  lineWidth?: ChartGridlineWidth;
  /**
   * Shows a border around the plot: one line on each of the 4 sides. Each line is drawn once, in
   * the colour and the `lineWidth` of the gridlines: the gridlines at the top and at the base of
   * the plot are not drawn. With no border, the bottom gridline is the baseline. There are no axis
   * lines.
   *
   * When it is not set, a chart with a ChartXAxis or a ChartYAxis has a border, and a chart with
   * no axis (a sparkline, or axes with `hide`) has none. With `labelPosition="overlap"` on
   * ChartYAxis and no `showBorder`, the chart has no border and the labels stay inside the plot.
   * `showBorder` set to true puts `overlap` labels in a `left` column. Web only: the native charts
   * ignore it.
   *
   * `horizontal={false}` hides the horizontal gridlines, as in recharts.
   *
   * To turn the default border off: `<ChartCartesianGrid showBorder={false} />`. That grid also
   * draws gridlines. For no border and no gridlines:
   * `<ChartCartesianGrid showBorder={false} horizontal={false} />`.
   * @default true for a chart with an axis, else false
   */
  showBorder?: boolean;
};

type ChartsCategoricalColorToken = `data.background.categorical.${DataColorCategories}.${keyof DataCategoricalEmphasis}`;
type ChartSequentialColorToken = `data.background.sequential.${Exclude<
  DataColorCategories,
  'gray'
>}.${keyof DataSequentialEmphasis}`;

type ChartColorToken = ChartsCategoricalColorToken | ChartSequentialColorToken;

/**
 * Pre-computed map of index to secondary label value for X-axis secondary labels.
 * This is computed in chart wrappers when secondaryDataKey is provided.
 */
type SecondaryLabelMap = Record<number, string | number | undefined>;

/**
 * Legend info for a reference band, surfaced through context so the shared
 * legend can render a swatch for it (the band's bound lines are invisible, so
 * they don't produce a Recharts legend entry).
 */
type ReferenceBandLegendInfo = {
  name: string;
  color: ChartsCategoricalColorToken | ChartSequentialColorToken;
  fillOpacity: number;
};

/**
 * Map of a line's dataKey to its reference-band range keys, surfaced through context so the shared
 * tooltip can show the industry range (low–high) for each series next to its value.
 */
type RangeMap = Record<
  string,
  {
    rangeLowerDataKey: string;
    rangeUpperDataKey: string;
    rangeName?: string;
  }
>;

/** One series at the active point of a chart. */
type ChartActivePointItem = {
  dataKey: string;
  name: string;
  value: number | string | undefined;
  /**
   * The value as the chart writes it: the tooltip `formatter`, else `valueFormat` (web only),
   * else the raw value. Text only: a `formatter` that returns a React node is not mirrored, and
   * the value falls back to the next source. `''` for a series with no value, kept with
   * ChartTooltip `filterNull={false}`.
   */
  formattedValue: string;
  /**
   * The series colour, as the chart colour token that ChartLine, ChartBar, ChartArea and
   * ChartDonutCell take in `color`. On a bar chart, the fill shade of the bar. Undefined when the
   * series has no token.
   *
   * It is a Blade token, not a CSS colour. To get a CSS colour, read it from the theme that
   * `useTheme()` gives: `item.color.split('.').reduce((value, key) => value[key], theme.colors)`.
   */
  color?: ChartsCategoricalColorToken | ChartSequentialColorToken;
};

/** The point a pointer, a tap or the arrow keys make active. */
type ChartActivePoint = {
  /** The index of the data row. On a donut, the index of the slice. */
  index: number;
  /** The raw label: the X value (Y on a horizontal bar chart), or the slice name. */
  label: string;
  /**
   * The label as the chart writes it: the tooltip `labelFormatter`, else the axis `tickFormatter`.
   * Text only: a formatter that returns a React node is not mirrored.
   */
  formattedLabel: string;
  items: ChartActivePointItem[];
};

/**
 * The hover readout prop of the line, area, bar and donut wrappers. Funnel and sankey do not take
 * it.
 */
type ChartActivePointProps = {
  /**
   * Called when the active point changes: a pointer moves to another point, a tap sets one, or
   * the arrow keys move to one. Called with null when the pointer leaves. Not on every move.
   * Use it to show the value in your own UI, for example a headline.
   *
   * The text follows the ChartTooltip `formatter` and `labelFormatter`, with the arguments the
   * web (recharts) tooltip gives them: `formatter(value, name, entry, index, payload)` and
   * `labelFormatter(label, payload)`. Native uses the same arguments, which can differ from what
   * the native tooltip passes. A custom ChartTooltip `content` is not mirrored. A series with no value at
   * the point is left out, unless ChartTooltip has `filterNull={false}`. Only text from a formatter
   * is mirrored: a React node falls back to `valueFormat` or the raw value. On native, the readout
   * ignores `valueFormat`, as the native tooltip does. The chart sends the point again when the
   * same point reads differently, and null on unmount.
   *
   * Each item's `color` is a Blade token. Inside a ChartTooltip `formatter`, the recharts payload
   * `entry.color` is still a CSS colour: only the readout item's `color` is a token.
   */
  onActivePointChange?: (point: ChartActivePoint | null) => void;
};

// State type - contains only the state values
type CommonChartComponentsStateType = {
  dataColorMapping?: DataColorMapping;
  chartName?: ChartName;
  selectedDataKeys?: string[];
  /**
   * Pre-computed map of index to secondary label value for X-axis secondary labels
   */
  secondaryLabelMap?: SecondaryLabelMap;
  /**
   * The number of data points in the chart, used for tick width calculation
   */
  dataLength?: number;
  /**
   * The data rows of the chart. ChartXAxis measures its labels from them.
   */
  chartData?: ReadonlyArray<Record<string, unknown>>;
  /**
   * Legend info for each reference band present in the chart (one per line with a range, plus any
   * standalone band), so the legend can render a swatch per band.
   */
  referenceBands?: ReferenceBandLegendInfo[];
  /**
   * Map of line dataKey -> range keys, so the tooltip can show each series' industry range.
   */
  rangeMap?: RangeMap;
  /**
   * The resolved border, from `showBorder` on ChartCartesianGrid, else on when an axis shows. The
   * wrapper draws it, and ChartCartesianGrid leaves out its base gridline.
   */
  showBorder?: boolean;
  /**
   * True when ChartCartesianGrid sets `showBorder`. ChartYAxis then shows `overlap` as `left`.
   */
  isBorderSet?: boolean;
  /**
   * True for a bar chart with `layout="vertical"`: its Y axis holds category names.
   */
  isVerticalBar?: boolean;
  /** True when a ChartYAxis child shows its labels. The legend gap reads it. */
  hasYLabels?: boolean;
  /**
   * The resolved Y label position, from `labelPosition` on ChartYAxis. The surface and the
   * legend read it.
   */
  yLabelPosition?: ChartResolvedYLabelPosition;
  /**
   * False when ChartCartesianGrid has `horizontal={false}`. The legend gap reads it.
   */
  yGridlines?: boolean;
  /**
   * The resolved gridline width, from `lineWidth` on ChartCartesianGrid, else `thinner`.
   * ChartCartesianGrid and the border read it.
   */
  gridlineWidth?: ChartGridlineWidth;
  /**
   * The legend placement, from `placement` on ChartLegend. ChartLegend reads it.
   */
  legendPlacement?: ChartDonutLegendPlacement;
  /**
   * The resolved legend gap token, from `gap` on ChartLegend. ChartLegend reads it.
   */
  legendGap?: ChartLegendGap;
  /**
   * The `radius` size of the ChartDonut. The donut legend reads it to sit next to the ring.
   */
  donutRadius?: 'small' | 'medium' | 'large';
  /**
   * The stroke style of each ChartLine, by dataKey. The legend of a line chart reads it.
   */
  lineStrokeStyles?: Record<string, ChartLineStrokeStyle>;
  /**
   * The value format of the chart wrapper. ChartYAxis and ChartTooltip read it.
   */
  valueFormat?: ChartValueFormat;
};

// Dispatch type - contains only the updater functions
type CommonChartComponentsDispatchType = {
  setDataColorMapping?: (dataColorMapping: DataColorMapping) => void;
  /**
   * Internal handler to set visible data keys.
   * Called by ChartLegend to sync selection state.
   */
  setSelectedDataKeys?: (selectedDataKeys: string[]) => void;
};

// Legacy combined type for backward compatibility
type CommonChartComponentsContextType = CommonChartComponentsStateType &
  CommonChartComponentsDispatchType;

/**
 * Props for custom label content renderer in chart components.
 * Use this type when providing a custom `content` function to the `label` prop.
 *
 * @example
 * ```tsx
 * <ChartBar
 *   dataKey="value"
 *   label={{
 *     position: 'top',
 *     content: (props: ChartLabelContentProps) => {
 *       const { x, y, width, value } = props;
 *       return <text x={x + width / 2} y={y - 8}>{value}</text>;
 *     },
 *   }}
 * />
 * ```
 */
type ChartLabelContentProps = RechartsLabelProps;

export type {
  ChartActivePoint,
  ChartActivePointItem,
  ChartActivePointProps,
  CommonChartComponentsContextType,
  CommonChartComponentsStateType,
  CommonChartComponentsDispatchType,
  ChartReferenceLineProps,
  ChartReferenceBandProps,
  ReferenceBandLegendInfo,
  RangeMap,
  ChartXAxisProps,
  ChartYAxisProps,
  ChartTooltipProps,
  ChartLegendProps,
  ChartCartesianGridProps,
  ChartsCategoricalColorToken,
  ChartSequentialColorToken,
  ChartLabelContentProps,
  Layout,
  Align,
  ChartYLabelPosition,
  ChartResolvedYLabelPosition,
  ChartGridlineWidth,
  ChartLegendPlacement,
  ChartDonutLegendPlacement,
  ChartLegendGap,
  ChartLineStrokeStyle,
  ChartWrapperDisplayProps,
  ChartValueFormat,
  DataColorMapping,
  ChartColorToken,
  SecondaryLabelMap,
};
