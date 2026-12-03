/**
 * Pure helpers for the GenUI CHART renderer (`RenderChartComponent` in GenUIComponents.web.tsx).
 *
 * They fit a GenUI chart to the box it renders in. A chart in a 256 to 520px box (a chat side
 * panel, a phone, a card in a narrow column) used to be taller than it was wide, drew every
 * X label on top of each other and repeated Y ticks. At 560px and wider the chart keeps the
 * height it had before: 350px.
 *
 * No layout here, so every rule is unit-tested without a browser.
 */
import dayjs from 'dayjs';
import { formatNumber } from '@razorpay/i18nify-js';
import type { ChartValueFormat, ChartYLabelPlacement } from '~components/Charts';
import {
  formatChartValueCompact,
  formatChartValueFull,
  formatPercentFull,
} from '~components/Charts/utils/chartValueFormat';

/** The full chart height before this change, and the height until the box is measured. */
const MAX_CHART_HEIGHT = 350;
const MIN_CHART_HEIGHT = 200;
/** Width ÷ height of a full chart between the min and the max height. */
const CHART_ASPECT_RATIO = 1.6;
const TINY_CHART_HEIGHT = 100;

/** About 1.4 X labels per 100px of chart width, never fewer than 2. */
const LABELS_PER_100PX = 1.4;
const MIN_X_LABELS = 2;

/** A donut ring is never in a box under this height, so a 2-row legend does not cut it. */
const DONUT_MIN_HEIGHT = 260;
/** Under this box width the donut takes the small radius. */
const DONUT_SMALL_RADIUS_WIDTH = 440;

/** At this box width and under, a chart with no `showBorder` has no border. */
const NO_BORDER_MAX_WIDTH = 640;

/** A pie with more slices than this is a bar list. */
const BAR_LIST_MIN_SLICES = 5;
/** In a box under this width, a pie is a bar list. */
const BAR_LIST_MAX_WIDTH = 300;

type ChartStep = 'day' | 'week' | 'month';
type ChartRow = Record<string, string | number>;

/** Calendar steps a date axis labels on, in points of its own step. */
const CALENDAR_STEPS: Record<ChartStep, number[]> = {
  day: [1, 2, 3, 4, 7, 14, 30],
  week: [1, 2, 4, 8],
  month: [1, 2, 3, 6, 12],
};

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
const DAY_MS = 24 * 60 * 60 * 1000;
const NBSP = '\u00a0';

/**
 * height = clamp(200, width ÷ 1.6, 350). 350px, as before, until the box is measured (0).
 */
const getChartHeight = (width: number): number => {
  if (width <= 0) return MAX_CHART_HEIGHT;
  return Math.round(
    Math.min(MAX_CHART_HEIGHT, Math.max(MIN_CHART_HEIGHT, width / CHART_ASPECT_RATIO)),
  );
};

/** A donut box is never under 260px, so the ring keeps room for its legend. */
const getDonutHeight = (width: number): number => Math.max(DONUT_MIN_HEIGHT, getChartHeight(width));

/** The donut radius: small under 440px. Unmeasured (0) keeps medium, as before. */
const getDonutRadius = (width: number): 'small' | 'medium' =>
  width > 0 && width < DONUT_SMALL_RADIUS_WIDTH ? 'small' : 'medium';

const getMaxXLabels = (width: number): number =>
  Math.max(MIN_X_LABELS, Math.floor((width * LABELS_PER_100PX) / 100));

/** True when every x value is an ISO day, "2026-10-01". */
const isDateAxis = (xs: string[]): boolean => xs.length > 0 && xs.every((x) => ISO_DAY.test(x));

/** The step of a date axis, from the gap between its first two points. */
const getDateStep = (xs: string[]): ChartStep => {
  if (xs.length < 2) return 'day';
  const gap = Math.abs(Date.parse(xs[1].slice(0, 10)) - Date.parse(xs[0].slice(0, 10))) / DAY_MS;
  if (gap >= 28) return 'month';
  if (gap >= 7) return 'week';
  return 'day';
};

/**
 * Label every k-th point, from the first. k is the smallest calendar step whose labels fit the
 * width. `ChartXAxis` then draws points 0, k, 2k ... through a number `interval` (k - 1), so the
 * labels are thinned once and each tick gets the width of the visible labels, not of all points.
 * At least 2 labels when there are 2 points or more. An unmeasured box (0) labels every point.
 */
const getXLabelStep = (count: number, width: number, step: ChartStep = 'day'): number => {
  if (count <= 1 || width <= 0) return 1;
  const max = getMaxXLabels(width);
  const candidate = CALENDAR_STEPS[step].find((k) => Math.ceil(count / k) <= max);
  if (candidate === undefined || Math.ceil(count / candidate) < MIN_X_LABELS) {
    // No calendar step fits: label the first and the last point.
    return count - 1;
  }
  return candidate;
};

/**
 * "1 Oct" for days and weeks, "Oct 26" for months, with a non-breaking space. The labels sit on a
 * step that fits the width, so they stay on one line. Blade wraps them at the space only when two
 * of them meet.
 */
const formatDateTick = (value: string, step: ChartStep = 'day'): string => {
  const date = dayjs(String(value).slice(0, 10));
  if (!ISO_DAY.test(String(value)) || !date.isValid()) return String(value);
  return step === 'month' ? date.format(`MMM${NBSP}YY`) : date.format(`D${NBSP}MMM`);
};

/**
 * The value format of a GenUI CHART. The names are Blade's `valueFormat` names: `currency`,
 * `count` and `percent`. `string` writes the number as it is.
 */
type GenUIValueFormatType = 'currency' | 'count' | 'percent' | 'string';

/**
 * Older names that models and prompts still send. `number` is `count`, `percentage` is `percent`.
 * The CHART takes them, and renders them as the Blade name.
 */
type GenUIValueFormatTypeAlias = 'number' | 'percentage';

type ChartValueFormatter = {
  type?: GenUIValueFormatType | GenUIValueFormatTypeAlias;
  currency?: string;
  suffix?: string;
};

/** The Blade name of a format type: `number` is `count`, `percentage` is `percent`. */
const normalizeValueFormatType = (type: unknown): GenUIValueFormatType | undefined => {
  if (type === 'number') return 'count';
  if (type === 'percentage') return 'percent';
  if (type === 'currency' || type === 'count' || type === 'percent' || type === 'string') {
    return type;
  }
  return undefined;
};

/**
 * The Blade `valueFormat` of a CHART: INR `currency`, `count` and `percent`. The chart wrapper
 * then writes the ticks and the tooltip, and gives a `count` chart of whole numbers whole ticks.
 * `undefined` for `string` and for another currency: GenUI writes those itself.
 */
const getBladeValueFormat = (
  valueFormatter: ChartValueFormatter = {},
): ChartValueFormat | undefined => {
  const type = normalizeValueFormatType(valueFormatter.type);
  if (type === 'currency') {
    const isINR = !valueFormatter.currency || valueFormatter.currency === 'INR';
    return isINR ? { type: 'currency' } : undefined;
  }
  if (type === 'count' || type === 'percent') return { type };
  return undefined;
};

/**
 * True when GenUI writes the ticks and the tooltip itself: for `string`, another currency than
 * INR, or a `suffix`. A `percent` with the suffix "%" needs none: Blade writes the "%".
 */
const hasGenUIValueFormat = (valueFormatter: ChartValueFormatter = {}): boolean => {
  const { suffix } = valueFormatter;
  const type = normalizeValueFormatType(valueFormatter.type);
  const hasSuffix = Boolean(suffix) && !(type === 'percent' && suffix === '%');
  return hasSuffix || getBladeValueFormat(valueFormatter) === undefined;
};

/**
 * A currency other than INR, as `formatNumber` writes it. A code `Intl` does not know ("US" while
 * the answer streams, or "XYZ") throws a RangeError: the number shows as it is, so the chart
 * still draws.
 */
const formatOtherCurrency = (
  num: number,
  currency: string | undefined,
  intlOptions: NonNullable<Parameters<typeof formatNumber>[1]>['intlOptions'],
): string => {
  try {
    return formatNumber(num, { currency: currency as 'INR', intlOptions });
  } catch {
    return String(num);
  }
};

/**
 * A compact Y tick, when GenUI writes the ticks itself. The Blade format, with the suffix after
 * it. Another currency than INR: compact, in the format `formatNumber` gives that currency.
 * `string`: the number as it is.
 */
const formatChartTick = (
  value: number | string,
  valueFormatter: ChartValueFormatter = {},
): string => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (Number.isNaN(num)) return String(value);
  const { suffix } = valueFormatter;
  const type = normalizeValueFormatType(valueFormatter.type);
  const withSuffix = (text: string): string => `${text}${suffix ?? ''}`;
  const bladeFormat = getBladeValueFormat(valueFormatter);
  if (type === 'percent') {
    const text = formatChartValueCompact(num, { type: 'percent' });
    return suffix === '%' ? text : withSuffix(text);
  }
  if (bladeFormat) return withSuffix(formatChartValueCompact(num, bladeFormat));
  if (type === 'currency') {
    return withSuffix(
      formatOtherCurrency(num, valueFormatter.currency, {
        notation: 'compact',
        maximumFractionDigits: 1,
      }),
    );
  }
  return withSuffix(String(num));
};

/**
 * The border when the node sets none: no border in a box of 640px or less, where a Y axis takes
 * too much of the width. A border above, and until the box is measured (0), as before.
 */
const getDefaultShowBorder = (width: number): boolean =>
  !(width > 0 && width <= NO_BORDER_MAX_WIDTH);

/** The node's `showBorder` when it is a boolean, else the default for the width. */
const resolveShowBorder = (showBorder: unknown, width: number): boolean =>
  typeof showBorder === 'boolean' ? showBorder : getDefaultShowBorder(width);

/**
 * The node's `yLabelPlacement` when it is a known value, else `left`. `outside` is a GenUI-only
 * alias for old nodes: a model can still send it, and it is `right`. Blade's `labelPlacement`
 * has no `outside`.
 */
const resolveYLabelPlacement = (yLabelPlacement: unknown): ChartYLabelPlacement => {
  if (yLabelPlacement === 'left' || yLabelPlacement === 'right' || yLabelPlacement === 'overlap') {
    return yLabelPlacement;
  }
  return yLabelPlacement === 'outside' ? 'right' : 'left';
};

/** A pie is a bar list above 4 slices, or in a box under 300px. Unmeasured (0) counts as wide. */
const shouldShowBarList = (slices: number, width: number): boolean =>
  slices >= BAR_LIST_MIN_SLICES || (width > 0 && width < BAR_LIST_MAX_WIDTH);

/** A share with 1 decimal and a % sign: 57.5%, 100.0%. */
const formatShare = formatPercentFull;

/**
 * The full value, for the tooltip and the bar list. The axis ticks stay compact.
 * - INR: ₹1,23,450.00. Indian grouping and 2 decimals. Other currencies: 2 decimals, in the
 *   format `formatNumber` gives that currency.
 * - `count` (or `number`): 1,23,450. Indian grouping. A value with a fraction keeps up to 2
 *   decimals.
 * - `percent` (or `percentage`): 12.5%. 1 decimal.
 * The suffix is added as on the ticks. A `percent` with the suffix "%" does not get it twice.
 */
const formatChartValue = (
  value: number | string,
  valueFormatter: ChartValueFormatter = {},
): string => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (Number.isNaN(num)) return String(value);
  const { currency, suffix } = valueFormatter;
  const type = normalizeValueFormatType(valueFormatter.type);
  const withSuffix = (text: string): string => `${text}${suffix ?? ''}`;
  if (type === 'percent') {
    const text = formatChartValueFull(num, { type: 'percent' });
    return suffix === '%' ? text : withSuffix(text);
  }
  if (type === 'currency') {
    const code = currency ? currency : 'INR';
    if (code === 'INR') return withSuffix(formatChartValueFull(num, { type: 'currency' }));
    return withSuffix(
      formatOtherCurrency(num, code, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    );
  }
  if (type === 'string') return withSuffix(String(num));
  return withSuffix(formatChartValueFull(num, { type: 'count' }));
};

type BarListRow = {
  label: string;
  value: number;
  /** The share of the total, 0 to 100. The bar is this wide. */
  share: number;
};

/**
 * The rows of the bar list that takes the place of a pie. Each bar is the row's share of the
 * total, not of the largest row: UPI at ₹5,20,000 of ₹9,05,000 is 57.5%. A value under 0 counts
 * as 0. Every row stays a row, in its order. Nothing folds into "Other".
 */
const getBarListRows = (
  rows: ChartRow[],
  nameKey: string,
  valueKey: string,
): { total: number; rows: BarListRow[] } => {
  const values = rows.map((row) => {
    const value = row[valueKey];
    return typeof value === 'number' && !Number.isNaN(value) ? Math.max(0, value) : 0;
  });
  const total = values.reduce((sum, value) => sum + value, 0);
  return {
    total,
    rows: rows.map((row, index) => ({
      label: String(row[nameKey]),
      value: values[index],
      share: total > 0 ? (values[index] / total) * 100 : 0,
    })),
  };
};

export {
  BAR_LIST_MAX_WIDTH,
  BAR_LIST_MIN_SLICES,
  NO_BORDER_MAX_WIDTH,
  formatChartTick,
  formatChartValue,
  formatShare,
  getBladeValueFormat,
  hasGenUIValueFormat,
  getBarListRows,
  getDefaultShowBorder,
  resolveShowBorder,
  resolveYLabelPlacement,
  shouldShowBarList,
  CHART_ASPECT_RATIO,
  DONUT_MIN_HEIGHT,
  DONUT_SMALL_RADIUS_WIDTH,
  MAX_CHART_HEIGHT,
  MIN_CHART_HEIGHT,
  NBSP,
  TINY_CHART_HEIGHT,
  formatDateTick,
  getChartHeight,
  getDateStep,
  getDonutHeight,
  getDonutRadius,
  getMaxXLabels,
  getXLabelStep,
  isDateAxis,
  normalizeValueFormatType,
};
export type {
  BarListRow,
  ChartRow,
  ChartStep,
  ChartValueFormatter,
  GenUIValueFormatType,
  GenUIValueFormatTypeAlias,
};
