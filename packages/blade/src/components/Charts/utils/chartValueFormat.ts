/**
 * Value formats for chart ticks and tooltips, in en-IN. An amount is always INR.
 *
 * - Ticks are compact: ₹1.5L, ₹1.2Cr, 1.5K, 12.5%. At most 1 decimal, no ".0".
 * - Tooltips are full: ₹1,23,450.00, 1,23,450, 12.5%.
 *
 * A chart wrapper takes one of these through its `valueFormat` prop. ChartYAxis then uses the
 * compact form for its ticks, and ChartTooltip the full form, unless they get their own
 * `tickFormatter` or `formatter`.
 */

type ChartValueFormat = {
  /**
   * - `currency`: an amount in INR, in lakh and crore: ₹1.5L, ₹1.2Cr. Only INR: the format has no
   *   other currency. For another currency, use the `tickFormatter` of the axis and the
   *   `formatter` of the tooltip.
   * - `count`: a number of things, with grouping. When each plotted value is a whole number, the
   *   value axis has whole ticks only, unless it sets its own `allowDecimals`. A value with a
   *   fraction keeps decimal ticks.
   * - `percent`: a value already in percent, 12.5 for 12.5%.
   */
  type: 'currency' | 'count' | 'percent';
};

const LOCALE = 'en-IN';

const toNumber = (value: unknown): number =>
  typeof value === 'number' ? value : parseFloat(String(value));

/** A share with 1 decimal and a % sign: 57.5%, 100.0%. */
const formatPercentFull = (value: number): string =>
  `${new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)}%`;

/** The compact form, for axis ticks: ₹1.5L, 1.5K, 12.5%. A value that is not a number stays. */
const formatChartValueCompact = (value: unknown, format: ChartValueFormat): string => {
  // A gap in the data (null) shows as blank, not as "null".
  if (value === null || value === undefined) return '';
  const num = toNumber(value);
  if (Number.isNaN(num)) return String(value);
  const compact: Intl.NumberFormatOptions = {
    notation: 'compact',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  };
  if (format.type === 'currency') {
    return new Intl.NumberFormat(LOCALE, {
      ...compact,
      style: 'currency',
      currency: 'INR',
    }).format(num);
  }
  if (format.type === 'percent') {
    return `${new Intl.NumberFormat(LOCALE, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }).format(num)}%`;
  }
  return new Intl.NumberFormat(LOCALE, compact).format(num);
};

/**
 * The full form, for tooltips: ₹1,23,450.00, 1,23,450, 12.5%. A count with a fraction keeps up to
 * 2 decimals. A value that is not a number stays.
 */
const formatChartValueFull = (value: unknown, format: ChartValueFormat): string => {
  // A gap in the data (null) shows as blank, not as "null".
  if (value === null || value === undefined) return '';
  const num = toNumber(value);
  if (Number.isNaN(num)) return String(value);
  if (format.type === 'currency') {
    return new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }
  if (format.type === 'percent') return formatPercentFull(num);
  return new Intl.NumberFormat(LOCALE, {
    maximumFractionDigits: Number.isInteger(num) ? 0 : 2,
  }).format(num);
};

/**
 * The value of a row at a `dataKey`, as recharts reads it: a key of the row, else a dot path
 * (`meta.date`).
 */
const readDataKey = (row: Record<string, unknown> | undefined, key: string): unknown => {
  if (!row) return undefined;
  if (key in row) return row[key];
  return key.split('.').reduce<unknown>((value, part) => {
    if (value === null || typeof value !== 'object') return undefined;
    return (value as Record<string, unknown>)[part];
  }, row);
};

/**
 * True when each plotted value is a whole number: 0, 3, 12, not 0.75. `keys` are the plotted
 * data keys. With none, each number in the rows counts. A value that is not a number is skipped.
 */
const isWholeNumberData = (
  rows: ReadonlyArray<Record<string, unknown>>,
  keys: ReadonlyArray<string>,
): boolean =>
  rows.every((row) =>
    (keys.length > 0 ? keys : Object.keys(row)).every((key) => {
      const value = readDataKey(row, key);
      return typeof value !== 'number' || Number.isInteger(value);
    }),
  );

export {
  formatChartValueCompact,
  formatChartValueFull,
  formatPercentFull,
  isWholeNumberData,
  readDataKey,
};
export type { ChartValueFormat };
