import React from 'react';
import { formatChartValueFull, readDataKey } from '../utils/chartValueFormat';
import type { ChartValueFormat } from '../utils/chartValueFormat';
import type { ChartActivePoint, ChartActivePointItem, ChartColorToken } from './types';
import { componentId } from './tokens';
import { findChildProps } from './chartDisplayOptions';

type ChartRow = Record<string, unknown>;

/** A series of a line, area or bar chart, as its wrapper knows it. */
type ActivePointSeries = {
  dataKey: string;
  name: string;
  /** A CSS colour, for the `payload` that ChartTooltip's formatters get. */
  color: string;
  /** The Blade token: the readout item's `color`. */
  colorToken: ChartColorToken;
};

/** A value or a label as text. A React node or an empty value gives undefined. */
const toText = (value: unknown): string | undefined =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;

/**
 * The props of the first child with this Blade component id. Arrays are flattened, and children
 * inside a fragment count, as for the display props.
 */
const getChildProps = <T>(children: React.ReactNode, id: string): T | undefined =>
  findChildProps<T>(children, id);

type TooltipFormatters = {
  formatter?: (...args: never[]) => unknown;
  labelFormatter?: (...args: never[]) => unknown;
  filterNull?: boolean;
};

/** One entry of the tooltip payload, in the shape ChartTooltip's formatters get from recharts. */
type TooltipPayloadEntry = {
  dataKey: string;
  name: string;
  value: unknown;
  color: string;
  payload: ChartRow;
};

/**
 * Builds the active point of a chart, with the same text as the chart. A value takes the
 * ChartTooltip `formatter`, else the wrapper `valueFormat` (web only), else its raw text. A label takes the
 * ChartTooltip `labelFormatter`, else the label axis `tickFormatter`, else its raw text.
 *
 * The formatters get the arguments ChartTooltip gives them: `formatter(value, name, entry, i,
 * payload)` and `labelFormatter(label, payload)`. `payload` lists one entry per series shown, as
 * `{ dataKey, name, value, color, payload: row }`, and `i` is the entry's place in it.
 *
 * A series with no value at the row is left out, as the tooltip does by default. With
 * `filterNull={false}` on ChartTooltip, it stays, with `formattedValue: ''`. A missing value is
 * never formatted. A custom ChartTooltip `content` is not mirrored: only the formatters are.
 */
const createActivePointBuilder = ({
  data,
  children,
  series,
  valueFormat,
  labelAxisId = componentId.chartXAxis,
  getLabel,
}: {
  data: ReadonlyArray<ChartRow>;
  children: React.ReactNode;
  series: ReadonlyArray<ActivePointSeries>;
  valueFormat?: ChartValueFormat;
  /** The axis that holds the labels: X, or Y on a bar chart with `layout="vertical"`. */
  labelAxisId?: string;
  /** The raw label of a row, when it is not a data key: the slice name of a donut. */
  getLabel?: (row: ChartRow, index: number) => unknown;
}): ((index: number) => ChartActivePoint | null) => {
  const tooltip = getChildProps<TooltipFormatters>(children, componentId.chartTooltip);
  const labelAxis = getChildProps<{ dataKey?: string; tickFormatter?: unknown }>(
    children,
    labelAxisId,
  );
  const key = labelAxis?.dataKey;
  const formatter = tooltip?.formatter as
    | ((
        value: unknown,
        name: string,
        entry: TooltipPayloadEntry,
        index: number,
        payload: TooltipPayloadEntry[],
      ) => unknown)
    | undefined;
  const labelFormatter = tooltip?.labelFormatter as
    | ((label: unknown, payload: TooltipPayloadEntry[]) => unknown)
    | undefined;
  // recharts' Tooltip default: a series with no value at the row is left out.
  const shouldFilterNull = tooltip?.filterNull !== false;
  const tickFormatter = labelAxis?.tickFormatter as
    | ((value: unknown, index: number) => unknown)
    | undefined;

  const isMissing = (value: unknown): boolean => value === null || value === undefined;

  /**
   * A formatter's text, or undefined when it gives no text or throws. A formatter that throws on
   * one row falls back to the next source, as the native tooltips do, so the chart still draws.
   */
  const tryText = (format: () => unknown): string | undefined => {
    try {
      const result = format();
      return toText(Array.isArray(result) ? result[0] : result);
    } catch {
      return undefined;
    }
  };

  const formatValue = (
    entry: TooltipPayloadEntry,
    entryIndex: number,
    payload: TooltipPayloadEntry[],
  ): string => {
    if (isMissing(entry.value)) return '';
    if (formatter) {
      const text = tryText(() => formatter(entry.value, entry.name, entry, entryIndex, payload));
      if (text !== undefined) return text;
    }
    if (valueFormat) return formatChartValueFull(entry.value, valueFormat);
    return toText(entry.value) ?? '';
  };

  return (index) => {
    const row = data[index];
    if (!row) return null;
    const getRawLabel = (): unknown => {
      if (getLabel) return getLabel(row, index);
      // A nested key (`meta.date`) reads as recharts reads it.
      return key ? readDataKey(row, key) : index;
    };
    const label = getRawLabel();
    const shown = series.filter(
      (item) => !shouldFilterNull || !isMissing(readDataKey(row, item.dataKey)),
    );
    const payload: TooltipPayloadEntry[] = shown.map((item) => ({
      dataKey: item.dataKey,
      name: item.name,
      value: readDataKey(row, item.dataKey),
      color: item.color,
      payload: row,
    }));
    const formattedLabel =
      (labelFormatter ? tryText(() => labelFormatter(label, payload)) : undefined) ??
      (tickFormatter ? tryText(() => tickFormatter(label, index)) : undefined) ??
      toText(label) ??
      '';
    const items: ChartActivePointItem[] = shown.map((item, entryIndex) => {
      const value = readDataKey(row, item.dataKey);
      return {
        dataKey: item.dataKey,
        name: item.name,
        value: typeof value === 'number' || typeof value === 'string' ? value : undefined,
        formattedValue: formatValue(payload[entryIndex], entryIndex, payload),
        color: item.colorToken,
      };
    });
    return { index, label: toText(label) ?? String(index), formattedLabel, items };
  };
};

/** True when two points read the same: the label and each item's key, value and text. */
const isSamePoint = (a: ChartActivePoint | null, b: ChartActivePoint | null): boolean => {
  if (a === null || b === null) return a === b;
  return (
    a.index === b.index &&
    a.label === b.label &&
    a.formattedLabel === b.formattedLabel &&
    a.items.length === b.items.length &&
    a.items.every((item, i) => {
      const other = b.items[i];
      return (
        item.dataKey === other.dataKey &&
        item.name === other.name &&
        // Object.is: a NaN value reads the same as itself, so it is not sent again and again.
        Object.is(item.value, other.value) &&
        item.formattedValue === other.formattedValue &&
        item.color === other.color
      );
    })
  );
};

/**
 * Calls `onChange` when the active point changes: the point at the active index, or null when no
 * point is active. It builds the point on each render and sends it only when it reads differently
 * from the last one sent. So a new index, new data, a series hidden in the legend or a new
 * `valueFormat` sends it again. The same point sends nothing. On unmount, it sends null if a point
 * was active.
 */
const useActivePointChange = (
  index: number | undefined,
  buildPoint: (index: number) => ChartActivePoint | null,
  onChange: ((point: ChartActivePoint | null) => void) | undefined,
): void => {
  const lastPointRef = React.useRef<ChartActivePoint | null>(null);
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;
  // No callback: build nothing, so the chart and its formatters run as before.
  const point = index === undefined || !onChange ? null : buildPoint(index);
  React.useEffect(() => {
    if (isSamePoint(lastPointRef.current, point)) return;
    lastPointRef.current = point;
    onChangeRef.current?.(point);
  });
  React.useEffect(
    () => () => {
      if (lastPointRef.current !== null) onChangeRef.current?.(null);
    },
    [],
  );
};

export { createActivePointBuilder, useActivePointChange, getChildProps };
export type { ActivePointSeries };
