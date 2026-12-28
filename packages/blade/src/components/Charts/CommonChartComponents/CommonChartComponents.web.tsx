import React from 'react';
import styled from 'styled-components';
import {
  XAxis as RechartsXAxis,
  YAxis as RechartsYAxis,
  CartesianGrid as RechartsCartesianGrid,
  Tooltip as RechartsTooltip,
  Legend as RechartsLegend,
  ReferenceLine as RechartsReferenceLine,
  Line as RechartsLine,
  usePlotArea,
  useChartWidth,
  useChartHeight,
} from 'recharts';
import {
  formatChartValueCompact,
  formatChartValueFull,
  getHighestColorInRange,
  isSequentialColor,
  isWholeNumberData,
  readDataKey,
  sanitizeString,
  totalChartColors,
} from '../utils';
import type {
  ChartReferenceLineProps,
  ChartReferenceBandProps,
  ChartXAxisProps,
  ChartYAxisProps,
  ChartTooltipProps,
  ChartLegendProps,
  ChartCartesianGridProps,
  Layout,
  ChartColorToken,
  DataColorMapping,
  SecondaryLabelMap,
} from './types';
import {
  RECT_HEIGHT,
  TEXT_BASELINE,
  PADDING_VERTICAL,
  PADDING_HORIZONTAL,
  X_AXIS_TICK_LINE_HEIGHT,
  X_AXIS_LABEL_GAP,
  X_AXIS_LABEL_OFFSET,
  X_AXIS_LABEL_HEIGHT,
  X_OFFSET,
  OVERLAP_Y_AXIS_WIDTH,
  Y_LABEL_HALF_CAP_EM,
  CAP_HEIGHT_EM,
  Y_NAME_MAX_WIDTH_SHARE,
  REFERENCE_BAND_LOWER_CLASS,
  REFERENCE_BAND_UPPER_CLASS,
  X_LABEL_ASCENT_EM,
  componentId,
} from './tokens';
import { calculateTextWidth, measureTextWidth, truncateToFit, truncateToWidth } from './utils';
import {
  getAppIntervalXLabelLayout,
  getBarXLabelLayout,
  getVisibleXLabelIndexes,
  getXLabelAnchor,
} from './xAxisLabels';
import type { WrappedXLabel } from './xAxisLabels';
import { getDonutLegendPosition } from '../DonutChart/donutLayout';
import { useCommonChartComponentsContext } from './CommonChartComponentsContext';
import { resolveYLabelPosition, useWarnOverriddenRechartsProps } from './chartDisplayOptions';
import getIn from '~utils/lodashButBetter/get';
import { Heading, Text } from '~components/Typography';
import { Box } from '~components/Box';
import { useTheme } from '~components/BladeProvider';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { useControllableState } from '~utils/useControllable';
import { logger } from '~utils/logger';

/**
 * Helper function to get the appropriate color for chart elements (tooltip, legend)
 *
 * This function resolves the color token for chart elements based on the chart type and color mapping.
 * The logic varies by chart type:
 * - For line/area charts: Returns the mapped color directly if it's not a custom color.
 *   If it is a custom color, it maps to the highest color in the range (unless it's sequential).
 * - For sequential colors: Returns the mapped color as-is
 * - For other cases: Uses getHighestColorInRange to get the highest intensity color from the range,
 *   with special handling for donut charts when custom colors are used or when there are more
 *   data points than the default color palette
 *
 * @param dataKey - The data key for the chart element
 * @param name - The name/value of the chart element
 * @param dataColorMapping - Color mapping object
 * @param chartName - Type of chart (line, area, donut, etc.)
 * @returns The resolved color token
 */
const getChartColor = (
  dataKey: string,
  name: string,
  dataColorMapping: DataColorMapping,
  chartName: string | undefined,
): ChartColorToken => {
  const colorKey = chartName === 'donut' ? sanitizeString(name ?? '') : dataKey;
  const mappedColorData = dataColorMapping?.[colorKey ?? ''];

  // Handle case where mappedColorData is undefined (e.g., during dynamic nameKey changes)
  if (!mappedColorData) {
    return 'data.background.categorical.azure.faint' as ChartColorToken;
  }

  const mappedColor = mappedColorData.colorToken;
  const isCustomColor = mappedColorData.isCustomColor;

  if ((chartName === 'line' || chartName === 'area') && !isCustomColor) {
    return mappedColor;
  }

  if (mappedColor && isSequentialColor(mappedColor)) {
    return mappedColor ?? 'data.background.categorical.azure.faint';
  }
  return getHighestColorInRange({
    colorToken: mappedColor ?? ('data.background.categorical.azure.faint' as ChartColorToken),
    followIntensityMapping:
      chartName === 'donut' &&
      (isCustomColor || Object.keys(dataColorMapping).length > totalChartColors),
  });
};

/**
 * One line of X label text in SVG. It never wraps. Its baseline sits `startDy` under `yOffset`.
 */
const xLabelText = ({
  text,
  fontSize,
  startDy,
  textAnchor,
  fill,
  fontFamily,
  fontWeight,
  letterSpacing,
  yOffset = 0,
}: {
  text: string;
  fontSize: number;
  startDy: number;
  textAnchor: 'start' | 'middle' | 'end';
  fill: string;
  fontFamily: string;
  fontWeight: number;
  letterSpacing: number;
  yOffset?: number;
}): JSX.Element => (
  <text
    x={0}
    y={yOffset}
    textAnchor={textAnchor}
    fill={fill}
    fontSize={fontSize}
    fontFamily={fontFamily}
    fontWeight={fontWeight}
    style={{ letterSpacing }}
  >
    <tspan x={0} dy={startDy}>
      {text}
    </tspan>
  </text>
);

/**
 * Custom tick component for the X axis.
 * - Primary label: one line. On a bar chart, `wrappedLabel` can put it on two lines, as
 *   `getBarXLabelLayout` sets. The tick sits on the base of the plot, and the label's top sits
 *   spacing.3 under it. A cut label holds its full text in an SVG title.
 * - Secondary label: optional label from the pre-computed secondaryLabelMap, one line under the
 *   primary label.
 * - Alignment: as `getXLabelAnchor` sets, for each line. A line or area chart starts its first
 *   label at its tick and ends its last label at its tick. Each other label is centred, unless
 *   that puts it past an edge of the chart: then it starts or ends at its tick, so it is not cut.
 */
const CustomXAxisTick = ({
  x,
  y,
  payload,
  secondaryLabelMap,
  theme,
  chartName,
  lastTick,
  tickFormatter,
  chartRight,
  wrappedLabel,
  secondaryMaxWidth,
}: {
  x: number;
  y: number;
  payload: { value: string; index: number };
  secondaryLabelMap?: SecondaryLabelMap;
  theme: ReturnType<typeof useTheme>['theme'];
  chartName?: string;
  lastTick: number;
  tickFormatter?: (value: string, index: number) => string;
  /** The right edge of the chart. `undefined` until the chart is measured. */
  chartRight?: number;
  /** The lines of a bar label that wraps. */
  wrappedLabel?: WrappedXLabel;
  /** The widest the secondary label can be. A wider one is cut with an ellipsis. */
  secondaryMaxWidth?: number;
}): JSX.Element => {
  const fontSize = theme.typography.fonts.size[75];

  // Apply tickFormatter if provided, otherwise use raw value
  const displayValue = tickFormatter
    ? tickFormatter(payload.value, payload.index)
    : String(payload.value);

  const lines = wrappedLabel?.lines ?? [displayValue];
  const lineHeight = theme.typography.lineHeights[75];

  const getAnchor = (text: string): 'start' | 'middle' | 'end' =>
    getXLabelAnchor({
      x,
      width:
        chartRight === undefined
          ? 0
          : measureTextWidth(text, {
              size: fontSize,
              weight: theme.typography.fonts.weight.regular,
              family: theme.typography.fonts.family.text,
            }),
      isFirst: payload.index === 0,
      isLast: payload.index === lastTick,
      isEdgeAnchored: chartName === 'line' || chartName === 'area',
      // The chart has no margin: its edges are the edges of the SVG.
      chartLeft: chartRight === undefined ? undefined : 0,
      chartRight,
    });

  // Common text style props
  const textStyleProps = {
    fontSize,
    // The baseline sits one ascent under the top of the label, which sits spacing.3 under the
    // tick.
    startDy: theme.spacing[3] + X_LABEL_ASCENT_EM * fontSize,
    textAnchor: getAnchor(lines[0]),
    fill: theme.colors.surface.text.gray.muted,
    fontFamily: theme.typography.fonts.family.text,
    fontWeight: theme.typography.fonts.weight.regular,
    letterSpacing: theme.typography.letterSpacings[100],
  } as const;

  // Secondary label from pre-computed map. It is cut to its slot, as the primary label is.
  const secondaryValue = secondaryLabelMap?.[payload.index];
  const secondaryFull = secondaryValue === undefined ? undefined : String(secondaryValue);
  const secondaryText =
    secondaryFull !== undefined && secondaryMaxWidth !== undefined
      ? truncateToFit(secondaryFull, Math.max(secondaryMaxWidth, 0), (part) =>
          measureTextWidth(part, {
            size: fontSize,
            weight: theme.typography.fonts.weight.regular,
            family: theme.typography.fonts.family.text,
          }),
        )
      : secondaryFull;
  const isSecondaryCut = secondaryText !== secondaryFull;
  const isAnyCut = Boolean(wrappedLabel?.isCut) || isSecondaryCut;

  return (
    <g transform={`translate(${x},${y})`}>
      {isAnyCut ? (
        <title>{isSecondaryCut ? `${displayValue} ${secondaryFull}` : displayValue}</title>
      ) : null}
      {lines.map((line, lineIndex) => (
        <React.Fragment key={lineIndex}>
          {xLabelText({
            ...textStyleProps,
            text: line,
            textAnchor: getAnchor(line),
            yOffset: lineIndex * lineHeight,
          })}
        </React.Fragment>
      ))}
      {secondaryText !== undefined
        ? xLabelText({
            ...textStyleProps,
            text: secondaryText,
            textAnchor: getAnchor(secondaryText),
            // One line under the primary label, with X_AXIS_LABEL_GAP between them.
            yOffset: (lines.length - 1) * lineHeight + X_AXIS_TICK_LINE_HEIGHT + X_AXIS_LABEL_GAP,
          })
        : null}
    </g>
  );
};

/**
 * Renders again each time the page loads a font, while `isActive`. recharts measures an `auto`
 * width Y axis on each render. A measure before the web font loads takes the fallback font, so
 * the label column comes out too narrow.
 */
const useRenderOnFontLoad = (isActive: boolean): number => {
  const [fontLoads, setFontLoads] = React.useState(0);
  React.useEffect(() => {
    if (!isActive || typeof document === 'undefined' || !document.fonts) return undefined;
    let isMounted = true;
    const onLoad = (): void => {
      if (isMounted) setFontLoads((count) => count + 1);
    };
    void document.fonts.ready.then(onLoad);
    document.fonts.addEventListener('loadingdone', onLoad);
    return () => {
      isMounted = false;
      document.fonts.removeEventListener('loadingdone', onLoad);
    };
  }, [isActive]);
  return fontLoads;
};

const ChartXAxisBody: React.FC<
  ChartXAxisProps & {
    thinning?: XLabelThinning;
    wrappedLabels?: WrappedXLabel[];
    secondaryMaxWidth?: number;
  }
> = ({
  interval: intervalProp,
  tickLine = false,
  label,
  dataKey,
  height,
  tickFormatter: tickFormatterProp,
  thinning,
  wrappedLabels,
  secondaryMaxWidth,
  ...props
}) => {
  const { theme } = useTheme();
  const chartRight = useChartWidth();
  const {
    secondaryLabelMap,
    chartName,
    dataLength,
    valueFormat,
  } = useCommonChartComponentsContext();
  // A number axis, as on a horizontal bar chart: `valueFormat` on the wrapper writes the ticks
  // compact, as the Y axis of the other charts, unless the axis has its own formatter.
  const tickFormatter =
    tickFormatterProp ??
    (props.type === 'number' && valueFormat
      ? (value: string) => formatChartValueCompact(value, valueFormat)
      : undefined);
  // We don't want to pass secondaryDataKey to recharts
  const { secondaryDataKey: _unusedsecondaryDataKey, ...restProps } = props;
  const shouldThinLabels = Boolean(thinning);
  const visibleLabelIndexes = thinning?.visibleLabelIndexes;
  const interval = shouldThinLabels ? 0 : intervalProp ?? 0;

  const lastTick = (dataLength ?? 1) - 1;

  // With no label, no space is kept for a label that is not there.
  const axisLabelSpace = label ? X_AXIS_LABEL_OFFSET + X_AXIS_LABEL_HEIGHT : 0;
  // The height is known: spacing.3 and one line, one more line for a bar label that wraps, and
  // one more for a secondary label.
  const hasWrappedLabel = Boolean(wrappedLabels?.some(({ lines }) => lines.length > 1));
  const tickHeight =
    theme.spacing[3] +
    X_AXIS_TICK_LINE_HEIGHT +
    (hasWrappedLabel ? theme.typography.lineHeights[75] : 0) +
    (secondaryLabelMap ? X_AXIS_LABEL_GAP + X_AXIS_TICK_LINE_HEIGHT : 0);
  const baseHeight = tickHeight + axisLabelSpace;

  // Position for X-axis label: below tick labels with offset
  const axisLabelY = tickHeight + X_AXIS_LABEL_OFFSET + X_AXIS_LABEL_HEIGHT / 2;

  return (
    <RechartsXAxis
      // The ticks sit on the base of the plot. CustomXAxisTick sets the gap under it.
      tickSize={0}
      tickMargin={0}
      // No axis line. The bottom gridline is the baseline, or `showBorder` draws the base.
      axisLine={false}
      {...restProps}
      height={baseHeight || height}
      interval={interval}
      tick={(tickProps: {
        x: string | number;
        y: string | number;
        payload: { value: string; index: number };
      }) => {
        // A thinned label is not drawn. Until the plot is measured, no label is drawn.
        if (shouldThinLabels && !visibleLabelIndexes?.has(tickProps.payload.index)) {
          return <g />;
        }
        return (
          <CustomXAxisTick
            x={Number(tickProps.x)}
            y={Number(tickProps.y)}
            payload={tickProps.payload}
            secondaryLabelMap={secondaryLabelMap}
            theme={theme}
            lastTick={lastTick}
            chartName={chartName}
            tickFormatter={tickFormatter}
            chartRight={chartRight}
            wrappedLabel={wrappedLabels?.[tickProps.payload.index]}
            secondaryMaxWidth={secondaryMaxWidth}
          />
        );
      }}
      tickLine={tickLine}
      stroke={theme.colors.surface.border.gray.muted}
      label={({ viewBox }: { viewBox: { x: number; y: number; width: number } }) => (
        <text
          x={viewBox.x + viewBox.width / 2 - X_OFFSET}
          y={viewBox.y + axisLabelY}
          textAnchor="middle"
          fill={theme.colors.surface.text.gray.muted}
          fontSize={theme.typography.fonts.size[75]}
          fontFamily={theme.typography.fonts.family.text}
          fontWeight={theme.typography.fonts.weight.regular}
          letterSpacing={theme.typography.letterSpacings[100]}
        >
          {label}
        </text>
      )}
      dataKey={dataKey}
    />
  );
};

/** X label thinning. `undefined` while the plot is not measured: no label is drawn. */
type XLabelThinning = { visibleLabelIndexes?: Set<number> };

/**
 * The X labels of a category axis, with at least spacing.3 between two labels. The widths are
 * measured in the tick font, as `tickFormatter` writes them. A label that `tickFormatter` leaves
 * blank never shows. `wrappedLabels` holds the lines of each label when a label wraps.
 * - With `interval`, the app's labels show, as `getAppIntervalXLabelLayout` sets. They wrap only
 *   when two of them meet.
 * - Line and area charts: the labels that fit on one line, as `getVisibleXLabelIndexes` sets.
 * - Bar charts: each label on one line, else on up to two lines, else thinned, as
 *   `getBarXLabelLayout` sets.
 */
const useXLabelLayout = ({
  dataKey,
  tickFormatter,
  padding,
  interval,
}: Pick<ChartXAxisProps, 'dataKey' | 'tickFormatter' | 'padding' | 'interval'>): XLabelThinning & {
  wrappedLabels?: WrappedXLabel[];
  secondaryMaxWidth?: number;
} => {
  const { theme } = useTheme();
  const { chartName, chartData, secondaryLabelMap } = useCommonChartComponentsContext();
  const plotArea = usePlotArea();
  const plotX = plotArea?.x ?? 0;
  const plotWidth = plotArea?.width;
  const chartWidth = useChartWidth();
  const fontLoads = useRenderOnFontLoad(true);
  return React.useMemo((): XLabelThinning & {
    wrappedLabels?: WrappedXLabel[];
    secondaryMaxWidth?: number;
  } => {
    if (!plotWidth || !chartWidth || !chartData || !dataKey) return {};
    const font = {
      size: theme.typography.fonts.size[75],
      weight: theme.typography.fonts.weight.regular,
      family: theme.typography.fonts.family.text,
    };
    const measure = (text: string): number => measureTextWidth(text, font);
    const texts = chartData.map((row, index) => {
      // A nested `dataKey` (`meta.date`) reads as recharts reads it.
      const value = readDataKey(row, String(dataKey)) as string;
      return tickFormatter ? tickFormatter(value, index) : String(value ?? '');
    });
    const secondaryWidths = chartData.map((_, index) => {
      const secondary = secondaryLabelMap?.[index];
      return secondary === undefined ? 0 : measure(String(secondary));
    });
    // The space one label has: `step` slots, less the gap to the next label.
    const slotCount = chartName === 'bar' ? texts.length : Math.max(texts.length - 1, 1);
    const getSecondaryMaxWidth = (step: number): number | undefined =>
      secondaryLabelMap ? (plotWidth / slotCount) * step - theme.spacing[3] : undefined;
    const paddingSides = typeof padding === 'object' ? padding : undefined;
    const layout = {
      plotWidth,
      minGap: theme.spacing[3],
      paddingLeft: paddingSides?.left,
      paddingRight: paddingSides?.right,
      // The chart has no margin: its edges are the edges of the SVG.
      chartLeft: -plotX,
      chartRight: chartWidth - plotX,
    };
    const isEdgeAnchored = chartName === 'line' || chartName === 'area';
    if (interval !== undefined) {
      const wrappedLabels = getAppIntervalXLabelLayout({
        ...layout,
        texts,
        interval,
        measure,
        isBand: chartName === 'bar',
        isEdgeAnchored,
      });
      return {
        wrappedLabels,
        secondaryMaxWidth:
          typeof interval === 'number' ? getSecondaryMaxWidth(interval + 1) : undefined,
      };
    }
    if (chartName === 'bar') {
      const { visibleLabelIndexes, wrappedLabels } = getBarXLabelLayout({
        ...layout,
        texts,
        measure,
      });
      // The secondary label takes the space of the visible labels' step.
      const step = visibleLabelIndexes
        .slice(1)
        .reduce(
          (smallest, index, i) => Math.min(smallest, index - visibleLabelIndexes[i]),
          visibleLabelIndexes.length > 1 ? Infinity : texts.length,
        );
      return {
        visibleLabelIndexes: new Set(visibleLabelIndexes),
        wrappedLabels,
        secondaryMaxWidth: getSecondaryMaxWidth(Number.isFinite(step) ? step : 1),
      };
    }
    const visibleLabelIndexes = getVisibleXLabelIndexes({
      ...layout,
      // A label with a secondary label takes the width of the wider of the two.
      widths: texts.map((text, index) =>
        text.trim() ? Math.max(measure(text), secondaryWidths[index]) : 0,
      ),
      isBand: false,
      isEdgeAnchored,
    });
    return { visibleLabelIndexes: new Set(visibleLabelIndexes) };
    // fontLoads: measure again once the web font is in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    plotX,
    plotWidth,
    chartWidth,
    chartData,
    dataKey,
    tickFormatter,
    padding,
    interval,
    chartName,
    secondaryLabelMap,
    theme,
    fontLoads,
  ]);
};

/** The X axis of a chart that thins its labels. */
const ChartXAxisWithThinning: React.FC<ChartXAxisProps> = (props) => {
  const { visibleLabelIndexes, wrappedLabels, secondaryMaxWidth } = useXLabelLayout(props);
  return (
    <ChartXAxisBody
      {...props}
      thinning={{ visibleLabelIndexes }}
      wrappedLabels={wrappedLabels}
      secondaryMaxWidth={secondaryMaxWidth}
    />
  );
};

/** The X axis of a chart with the app's own `interval`: no thinning. Labels that meet wrap. */
const ChartXAxisWithAppInterval: React.FC<ChartXAxisProps> = (props) => {
  const { wrappedLabels, secondaryMaxWidth } = useXLabelLayout(props);
  return (
    <ChartXAxisBody
      {...props}
      wrappedLabels={wrappedLabels}
      secondaryMaxWidth={secondaryMaxWidth}
    />
  );
};

/** recharts' default tick count on a number axis. The fitted count is never more. */
const NUMBER_AXIS_MAX_TICKS = 5;

/**
 * The tick count of a number axis that fits its plot. Each label keeps at least `spacing.3`
 * from the next. The widest label is the largest row total, written as the ticks are. The end
 * labels end at the plot edge, so a slot is one and a half labels wide plus the gap. It reads the
 * data, not the axis domain, so a new count cannot change its own input.
 */
const useNumberAxisTickCount = ({
  plotWidth,
  format,
}: {
  plotWidth?: number;
  format: (value: number) => string;
}): number | undefined => {
  const { theme } = useTheme();
  const { chartData } = useCommonChartComponentsContext();
  const fontLoads = useRenderOnFontLoad(true);
  return React.useMemo(() => {
    if (!plotWidth || !chartData || chartData.length === 0) return undefined;
    const rowTotals = chartData.map((row) =>
      Object.values(row).reduce<number>(
        (total, value) => (typeof value === 'number' && value > 0 ? total + value : total),
        0,
      ),
    );
    const largest = Math.max(...rowTotals, 0);
    const font = {
      size: theme.typography.fonts.size[75],
      weight: theme.typography.fonts.weight.regular,
      family: theme.typography.fonts.family.text,
    };
    // Ticks are round numbers: measure whole values near the largest and half of it.
    const widest = Math.max(
      ...[largest, Math.round(largest / 2)].map((value) => measureTextWidth(format(value), font)),
    );
    const slot = widest * 1.5 + theme.spacing[3];
    return Math.max(2, Math.min(NUMBER_AXIS_MAX_TICKS, Math.floor(plotWidth / slot) + 1));
    // fontLoads: measure again once the web font is in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plotWidth, chartData, format, theme, fontLoads]);
};

/**
 * `{ allowDecimals: false }` for a `count` chart whose plotted values are all whole numbers, so
 * the value axis has whole ticks: 0, 1, 2, 3, not 0.75. Else nothing. The plotted keys are the
 * series of the chart. An axis with its own `allowDecimals` keeps it: spread this before it.
 */
const useCountWholeTicks = (): { allowDecimals?: false } => {
  const { valueFormat, chartData, dataColorMapping } = useCommonChartComponentsContext();
  return React.useMemo(
    () =>
      valueFormat?.type === 'count' &&
      isWholeNumberData(chartData ?? [], Object.keys(dataColorMapping ?? {}))
        ? { allowDecimals: false }
        : {},
    [valueFormat, chartData, dataColorMapping],
  );
};

/**
 * The number X axis, as on a horizontal bar chart. Its ticks thin out to fit the
 * width, and its end labels stay inside the chart.
 */
const ChartXAxisNumber: React.FC<ChartXAxisProps> = (props) => {
  const { valueFormat } = useCommonChartComponentsContext();
  const plotArea = usePlotArea();
  const { tickFormatter } = props;
  const format = React.useCallback(
    (value: number): string => {
      if (tickFormatter) return tickFormatter(String(value), 0);
      if (valueFormat) return formatChartValueCompact(value, valueFormat);
      return String(value);
    },
    [tickFormatter, valueFormat],
  );
  const fittedTickCount = useNumberAxisTickCount({ plotWidth: plotArea?.width, format });
  const countWholeTicks = useCountWholeTicks();
  // An explicit tick count or tick list wins.
  const tickCount = props.tickCount ?? (props.ticks === undefined ? fittedTickCount : undefined);
  return (
    <ChartXAxisBody
      {...countWholeTicks}
      {...props}
      {...(tickCount !== undefined ? { tickCount } : {})}
    />
  );
};

const _ChartXAxis: React.FC<ChartXAxisProps> = (props) => {
  const { chartData } = useCommonChartComponentsContext();
  const isCategoryAxis = props.type !== 'number' && Boolean(props.dataKey && chartData);
  // A category axis with no `interval` thins its labels to fit. With the app's `interval`, its
  // labels wrap when two of them meet.
  if (isCategoryAxis && props.interval === undefined) return <ChartXAxisWithThinning {...props} />;
  if (isCategoryAxis && typeof props.interval === 'number') {
    return <ChartXAxisWithAppInterval {...props} />;
  }
  if (props.type === 'number') return <ChartXAxisNumber {...props} />;
  return <ChartXAxisBody {...props} />;
};

const ChartXAxis = assignWithoutSideEffects(_ChartXAxis, {
  componentId: componentId.chartXAxis,
});

/**
 * `showBorder`: the border of the plot. One line on each of the 4 sides, each drawn once, in the
 * colour and the width of the gridlines. ChartCartesianGrid leaves out its gridlines at the top
 * and at the base of the plot, so the top and the bottom lines are not drawn twice.
 *
 * The line, area and bar wrappers draw it once per chart, inside the recharts chart. It needs no
 * ChartYAxis, and two Y axes draw it once.
 */
const ChartPlotBorder = (): JSX.Element | null => {
  const { theme } = useTheme();
  const { gridlineWidth = 'thinner', showBorder = false } = useCommonChartComponentsContext();
  const plotArea = usePlotArea();
  if (!showBorder || !plotArea) return null;
  const left = plotArea.x;
  const right = plotArea.x + plotArea.width;
  const top = plotArea.y;
  const bottom = plotArea.y + plotArea.height;
  const lineProps = {
    stroke: theme.colors.surface.border.gray.muted,
    strokeWidth: theme.border.width[gridlineWidth],
    fill: 'none',
  };
  return (
    <g data-blade-chart-plot-border="">
      <line
        data-blade-chart-plot-border-side="top"
        x1={left}
        x2={right}
        y1={top}
        y2={top}
        {...lineProps}
      />
      <line
        data-blade-chart-plot-border-side="left"
        x1={left}
        x2={left}
        y1={top}
        y2={bottom}
        {...lineProps}
      />
      <line
        data-blade-chart-plot-border-side="right"
        x1={right}
        x2={right}
        y1={top}
        y2={bottom}
        {...lineProps}
      />
      <line
        data-blade-chart-plot-border-side="bottom"
        x1={left}
        x2={right}
        y1={bottom}
        y2={bottom}
        {...lineProps}
      />
    </g>
  );
};

const _ChartYAxis: React.FC<ChartYAxisProps> = ({ labelPosition, ...props }) => {
  const { theme } = useTheme();
  const {
    yLabelPosition: chartYLabelPosition = 'left',
    isBorderSet = false,
    isVerticalBar = false,
    valueFormat,
    chartName,
  } = useCommonChartComponentsContext();
  const countWholeTicks = useCountWholeTicks();
  // The axis' own `labelPosition`, else the one the wrapper read from the first ChartYAxis.
  const yLabelPosition =
    labelPosition !== undefined
      ? resolveYLabelPosition(labelPosition, {
          isBorderSet,
          isVerticalBar,
          isBar: chartName === 'bar',
        })
      : chartYLabelPosition;
  // `labelPosition` wins over recharts' `orientation` and `mirror`. Unset, they apply as before.
  const hasOwnPlacement = labelPosition !== undefined;
  useWarnOverriddenRechartsProps(
    [
      {
        bladeProp: 'labelPosition',
        rechartsProp: 'orientation',
        isBothSet: hasOwnPlacement && props.orientation !== undefined,
      },
      {
        bladeProp: 'labelPosition',
        rechartsProp: 'mirror',
        isBothSet: hasOwnPlacement && props.mirror !== undefined,
      },
    ],
    'ChartYAxis',
  );
  const isOverlap = yLabelPosition === 'overlap';
  const isLabelColumn = !isOverlap;
  const tickFontSize = theme.typography.fonts.size[75];
  useRenderOnFontLoad(isLabelColumn);
  const chartWidth = useChartWidth();
  // Horizontal bar: a name longer than its share of the chart width is cut, with an ellipsis.
  // The tooltip shows the full name.
  const nameMaxWidth =
    isVerticalBar && chartWidth ? chartWidth * Y_NAME_MAX_WIDTH_SHARE : undefined;
  const getDefaultTickFormatter = (): ((value: unknown) => string) | undefined => {
    if (isVerticalBar) {
      if (nameMaxWidth === undefined) return undefined;
      return (value) =>
        truncateToWidth(String(value ?? ''), nameMaxWidth, {
          size: tickFontSize,
          weight: theme.typography.fonts.weight.regular,
          family: theme.typography.fonts.family.text,
        });
    }
    if (valueFormat) return (value) => formatChartValueCompact(value, valueFormat);
    return undefined;
  };
  const defaultTickFormatter = getDefaultTickFormatter();

  return (
    <RechartsYAxis
      // `overlap`: almost no width. The ticks are mirrored into the plot, so the gridlines run the
      // full width of the chart. Not 0: recharts draws no axis of width 0. tickSize and tickMargin
      // 0: the ticks start at the left edge of the plot, as the X axis.
      {...(isOverlap
        ? {
            width: OVERLAP_Y_AXIS_WIDTH,
            mirror: true,
            tickSize: 0,
            tickMargin: 0,
          }
        : {})}
      // `left` (the default) and `right`: a column as wide as its widest label plus the tick
      // margin, with no fixed gutter. The chart margin on that side is 0, so the widest label
      // meets the edge of the chart. recharts aligns the labels towards the axis. interval 0: each
      // value label on its own tick. recharts' default moves the top label off its gridline. A bar
      // chart with `layout="vertical"` gets the same column for its category names. Its names
      // thin when they meet, as recharts does, so many rows in a short chart do not overlap.
      {...(isLabelColumn
        ? {
            orientation: yLabelPosition === 'right' ? ('right' as const) : ('left' as const),
            width: 'auto' as const,
            interval: isVerticalBar ? ('preserveStartEnd' as const) : 0,
            tickSize: 0,
            tickMargin: theme.spacing[3],
          }
        : {})}
      // No axis line. `showBorder` draws the left and the right of the plot.
      axisLine={false}
      // The default ticks, unless the axis has its own formatter: `valueFormat` on the wrapper
      // writes them compact. The names of a horizontal bar chart are cut to a width instead.
      {...(defaultTickFormatter ? { tickFormatter: defaultTickFormatter } : {})}
      // The category axis of a horizontal bar chart holds names, not values.
      {...(isVerticalBar ? {} : countWholeTicks)}
      {...props}
      {...(hasOwnPlacement
        ? {
            orientation: yLabelPosition === 'right' ? ('right' as const) : ('left' as const),
            mirror: yLabelPosition === 'overlap',
          }
        : {})}
      tick={{
        fill: theme.colors.surface.text.gray.muted,
        fontSize: tickFontSize,
        fontFamily: theme.typography.fonts.family.text,
        fontWeight: theme.typography.fonts.weight.regular,
        letterSpacing: theme.typography.letterSpacings[100],
        ...(isOverlap
          ? {
              // Each tick sits just below its gridline, not across it. recharts centres a tick
              // label on its gridline. Half the cap height moves its top to the gridline, then
              // spacing.3 below it.
              dy: theme.spacing[3] + Y_LABEL_HALF_CAP_EM * tickFontSize,
              // A thin halo in the surface colour, so a line or an area under a tick cannot hide
              // it: 1px outside the glyphs.
              stroke: theme.colors.surface.background.gray.intense,
              strokeWidth: theme.border.width.thicker,
              strokeLinejoin: 'round',
              paintOrder: 'stroke',
            }
          : {}),
      }}
      tickLine={false}
      stroke={theme.colors.surface.border.gray.muted}
      label={{
        value: props?.label,
        position: 'insideLeft',
        style: {
          textAnchor: 'middle',
          fill: theme.colors.surface.text.gray.muted,
          fontSize: theme.typography.fonts.size[75],
          fontWeight: theme.typography.fonts.weight.regular,
          fontFamily: theme.typography.fonts.family.text,
          letterSpacing: theme.typography.letterSpacings[100],
          lineHeight: theme.typography.lineHeights[500],
        },
        angle: -90,
        fill: theme.colors.surface.text.gray.subtle,
      }}
      dataKey={props?.dataKey}
    />
  );
};

// The component id lets a bar chart with `layout="vertical"` read its labels for
// `onActivePointChange`.
const ChartYAxis = assignWithoutSideEffects(_ChartYAxis, {
  componentId: componentId.chartYAxis,
});

/** The props recharts gives each horizontal gridline. */
type GridLineProps = {
  x1?: number;
  x2?: number;
  y1?: number;
  y2?: number;
  y?: number;
  height?: number;
  stroke?: string;
  strokeWidth?: number | string;
};

/**
 * `showBorder`: each horizontal gridline but the ones at the top and at the base of the plot. The
 * border draws the top and the base, so each is drawn once.
 */
const renderGridLineInsidePlot = (lineProps: GridLineProps): JSX.Element => {
  const { x1, x2, y1, y2, y = 0, height = 0, stroke, strokeWidth } = lineProps;
  const isOnBorder =
    y1 !== undefined && (Math.abs(y1 - y) < 0.5 || Math.abs(y1 - (y + height)) < 0.5);
  if (isOnBorder) {
    return <g />;
  }
  return (
    <line x1={x1} x2={x2} y1={y1} y2={y2} stroke={stroke} strokeWidth={strokeWidth} fill="none" />
  );
};

const _ChartCartesianGrid: React.FC<ChartCartesianGridProps> = ({
  lineWidth: lineWidthProp,
  showBorder: _showBorder,
  horizontal: horizontalProp,
  ...props
}) => {
  const { theme } = useTheme();
  const { gridlineWidth, showBorder = false } = useCommonChartComponentsContext();
  // The grid's own `lineWidth`, else the one the wrapper read from it.
  const lineWidth = lineWidthProp ?? gridlineWidth;
  useWarnOverriddenRechartsProps(
    [
      {
        bladeProp: 'lineWidth',
        rechartsProp: 'strokeWidth',
        isBothSet: lineWidthProp !== undefined && props.strokeWidth !== undefined,
      },
    ],
    'ChartCartesianGrid',
  );

  // `horizontal={false}` hides the gridlines. With the border, the gridlines at the top and at the
  // base of the plot are left out, unless `horizontal` draws the gridlines its own way.
  const getHorizontal = (): ChartCartesianGridProps['horizontal'] | undefined => {
    if (horizontalProp === false) return false;
    if (showBorder && (horizontalProp === undefined || horizontalProp === true)) {
      return renderGridLineInsidePlot as ChartCartesianGridProps['horizontal'];
    }
    return horizontalProp;
  };
  const horizontal = getHorizontal();
  const strokeWidth = lineWidth ? theme.border.width[lineWidth] : undefined;

  return (
    <RechartsCartesianGrid
      stroke={theme.colors.surface.border.gray.muted}
      vertical={false}
      // `lineWidth` unset: the default width, unless the grid has its own `strokeWidth`. With no
      // width at all, recharts' 1px, as before.
      {...(strokeWidth !== undefined && lineWidthProp === undefined ? { strokeWidth } : {})}
      {...(horizontal !== undefined ? { horizontal } : {})}
      {...props}
      // `lineWidth` set: it wins over `strokeWidth`.
      {...(strokeWidth !== undefined && lineWidthProp !== undefined ? { strokeWidth } : {})}
    />
  );
};

const ChartCartesianGrid = assignWithoutSideEffects(_ChartCartesianGrid, {
  componentId: componentId.chartCartesianGrid,
});

const CustomTooltip = ({
  item,
  index,
  payload,
  formatter,
}: {
  item: {
    name: string;
    value: string;
    color: string;
    dataKey: string;
    payload: Record<string, unknown>;
  };
  index: number;
  payload: ReadonlyArray<unknown>;
  formatter?: ChartTooltipProps['formatter'];
}): JSX.Element => {
  const { theme } = useTheme();
  const { dataColorMapping, chartName, rangeMap, valueFormat } = useCommonChartComponentsContext();

  const toolTipColor = getChartColor(item.dataKey, item.name, dataColorMapping ?? {}, chartName);

  // recharts' `formatter`: it returns the value, or a [value, name] pair.
  const formatted = formatter
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      formatter(item.value, item.name, item as any, index, payload as any)
    : item.value;
  const [displayValue, displayName] = Array.isArray(formatted)
    ? [formatted[0], formatted[1] ?? item.name]
    : [formatted, item.name];

  // If this series has a reference band, show its industry range (low–high) beneath the value.
  const range = rangeMap?.[item.dataKey];
  const lowerValue = range ? item.payload?.[range.rangeLowerDataKey] : undefined;
  const upperValue = range ? item.payload?.[range.rangeUpperDataKey] : undefined;
  const hasRange =
    range &&
    lowerValue !== undefined &&
    lowerValue !== null &&
    upperValue !== undefined &&
    upperValue !== null;

  return (
    <Box key={`tooltip-${item.name}`} paddingY="spacing.1">
      <Box display="flex" alignItems="center" justifyContent="space-between" gap="spacing.4">
        <Box display="flex" gap="spacing.3" alignItems="center" justifyContent="center">
          <div
            style={{
              width: theme.spacing[4],
              height: theme.spacing[4],
              backgroundColor: getIn(theme.colors, toolTipColor),
              borderRadius: theme.border.radius.small,
            }}
          />
          <Text size="small" weight="regular" color="surface.text.staticWhite.normal">
            {displayName}
          </Text>
        </Box>
        <Text size="small" weight="regular" color="surface.text.staticWhite.normal">
          {displayValue}
        </Text>
      </Box>
      {hasRange ? (
        <Box
          display="flex"
          alignItems="center"
          justifyContent="space-between"
          gap="spacing.4"
          // Indents the range row to start exactly under the series name above it: the colour
          // swatch (spacing.4) plus the gap between it and the name (spacing.3). spacing.5 (16px)
          // was 4px short of that sum (20px), leaving the label visibly adrift to the left.
          paddingLeft="spacing.6"
        >
          <Text size="xsmall" weight="regular" color="surface.text.staticWhite.muted">
            {range?.rangeName ?? 'Industry'}
          </Text>
          <Text size="xsmall" weight="regular" color="surface.text.staticWhite.muted">
            {/* `valueFormat`: the band bounds in full, as the series value above. */}
            {valueFormat
              ? `${formatChartValueFull(lowerValue, valueFormat)}–${formatChartValueFull(
                  upperValue,
                  valueFormat,
                )}`
              : `${String(lowerValue)}–${String(upperValue)}`}
          </Text>
        </Box>
      ) : null}
    </Box>
  );
};

const _ChartTooltip: React.FC<ChartTooltipProps> = (props) => {
  const { theme } = useTheme();
  const { valueFormat } = useCommonChartComponentsContext();
  // `valueFormat` on the wrapper: full values, unless the tooltip has its own formatter.
  const formatter: ChartTooltipProps['formatter'] =
    props.formatter ??
    (valueFormat ? (value: unknown) => formatChartValueFull(value, valueFormat) : undefined);
  return (
    <RechartsTooltip
      content={({ payload, label }) => {
        const filteredPayLoad = payload.filter((item) => item.type !== 'none');
        return (
          <div
            style={{
              backgroundColor: theme.colors.surface.icon.staticBlack.normal,
              borderRadius: theme.border.radius.large,
              border: `1px solid ${theme.colors.surface.border.gray.muted}`,
              padding: theme.spacing[4],
            }}
          >
            <Heading size="small" weight="semibold" color="surface.text.staticWhite.normal">
              {/* recharts' `labelFormatter`, as the X axis has `tickFormatter`. */}
              {props.labelFormatter ? props.labelFormatter(label, payload) : label}
            </Heading>
            <Box paddingTop={label ? 'spacing.4' : undefined}>
              {filteredPayLoad.map((item, index) => (
                <CustomTooltip
                  item={item}
                  key={item.name}
                  index={index}
                  payload={filteredPayLoad}
                  formatter={formatter}
                />
              ))}
            </Box>
          </div>
        );
      }}
      cursor={{ fill: 'transparent', stroke: 'transparent' }}
      {...props}
    />
  );
};

// The component id lets a wrapper read the tooltip formatters for `onActivePointChange`.
const ChartTooltip = assignWithoutSideEffects(_ChartTooltip, {
  componentId: componentId.chartTooltip,
});

const StyledLegendWrapper = styled.button<{
  $isHidden: boolean;
  $isClickable: boolean;
}>(({ theme, $isHidden, $isClickable }) => ({
  display: 'flex',
  alignItems: 'center',
  cursor: $isClickable ? 'pointer' : 'default',
  opacity: $isHidden ? 0.4 : 1,
  background: 'none',
  border: 'none',
  // No side padding, so the gap between two items is the legend's column gap only. The item stays
  // 28px tall.
  padding: `${theme.spacing[2]}px 0`,
  '& p': {
    color: theme.colors.surface.text.gray.muted,
    textDecoration: $isHidden ? 'line-through' : 'none',
    transition: $isClickable
      ? `color ${theme.motion.duration.xquick}ms ${theme.motion.easing.linear}`
      : 'none',
  },
  '&:hover p': {
    color: $isClickable
      ? theme.colors.surface.text.gray.normal
      : theme.colors.surface.text.gray.muted,
  },
}));

const LegendItem = ({
  entry,
  index,
  isSelected,
  onClick,
  isClickable,
}: {
  entry: {
    color: string;
    value: string;
    dataKey: string;
  };
  index: number;
  isSelected: boolean;
  onClick: (dataKey: string) => void;
  isClickable: boolean;
}): JSX.Element => {
  const { theme } = useTheme();
  const { dataColorMapping, chartName, lineStrokeStyles } = useCommonChartComponentsContext();

  const legendColor = getChartColor(entry.dataKey, entry.value, dataColorMapping ?? {}, chartName);
  // A line chart shows each series as a line in its own stroke style, with the dash of the
  // `border.style` token. Area, bar and donut keep the square.
  const isLineSwatch = chartName === 'line';
  const lineStrokeStyle = lineStrokeStyles?.[entry.dataKey] ?? 'solid';
  const lineDash =
    lineStrokeStyle === 'solid' ? undefined : theme.border.style[lineStrokeStyle].join(' ');

  // For donut charts, use sanitized value (name) as the key, for other charts use dataKey
  const legendKey = chartName === 'donut' ? sanitizeString(entry.value ?? '') : entry.dataKey;

  return (
    <StyledLegendWrapper
      key={`item-${index}`}
      $isHidden={!isSelected}
      $isClickable={isClickable}
      onClick={
        isClickable
          ? () => {
              onClick(legendKey);
            }
          : undefined
      }
      type="button"
    >
      <Box display="flex" gap="spacing.3" justifyContent="center" alignItems="center">
        {isLineSwatch ? (
          <svg
            width={theme.spacing[5]}
            height={theme.spacing[4]}
            aria-hidden="true"
            data-blade-legend-swatch={lineStrokeStyle}
            style={{ display: 'block' }}
          >
            <line
              x1={0}
              x2={theme.spacing[5]}
              y1={theme.spacing[4] / 2}
              y2={theme.spacing[4] / 2}
              stroke={getIn(theme.colors, legendColor)}
              strokeWidth={theme.border.width.thicker}
              strokeDasharray={lineDash}
            />
          </svg>
        ) : (
          <span
            style={{
              backgroundColor: getIn(theme.colors, legendColor),
              width: theme.spacing[4],
              height: theme.spacing[4],
              display: 'inline-block',
              borderRadius: theme.border.radius['2xsmall'],
            }}
          />
        )}
        <Text size="medium" color="surface.text.gray.muted">
          {entry.value}
        </Text>
      </Box>
    </StyledLegendWrapper>
  );
};

/**
 * Informational (non-toggleable) legend entries for the reference band(s). Bands aren't selectable
 * series, so each renders a static square swatch in the band's fill colour + its label. One entry
 * per band (a per-line band or the standalone band).
 */
const ReferenceBandLegendSwatch = (): JSX.Element | null => {
  const { theme } = useTheme();
  const { referenceBands } = useCommonChartComponentsContext();
  if (!referenceBands || referenceBands.length === 0) return null;
  return (
    <>
      {referenceBands.map((band, index) => (
        <Box
          display="flex"
          alignItems="center"
          // No side padding, as a series item.
          padding={['spacing.2', 'spacing.0']}
          key={`reference-band-${index}`}
        >
          <Box display="flex" gap="spacing.3" justifyContent="center" alignItems="center">
            <span
              style={{
                backgroundColor: getIn(theme.colors, band.color),
                opacity: band.fillOpacity,
                width: theme.spacing[4],
                height: theme.spacing[4],
                display: 'inline-block',
                borderRadius: theme.border.radius['2xsmall'],
              }}
            />
            <Text size="medium" color="surface.text.gray.muted">
              {band.name}
            </Text>
          </Box>
        </Box>
      ))}
    </>
  );
};

const CustomSquareLegend = (props: {
  payload?: Array<{
    payload: {
      legendType: 'none' | 'line';
      type: 'none' | 'line';
    };
    value: string;
    color: string;
    type: 'none' | 'line';
    dataKey: string;
  }>;
  layout: Layout;
  selectedDataKeys: string[];
  onClick: (dataKey: string) => void;
}): JSX.Element | null => {
  const { payload, layout, selectedDataKeys, onClick } = props;
  const {
    chartName,
    dataColorMapping,
    referenceBands,
    legendPlacement,
  } = useCommonChartComponentsContext();

  /*
  This is a custom legend component that is used to display the legend for the chart.
  we need to show the legend only if the legendType is not none. (for example in line chart we don't want to show the legend for the reference line)
  so we are filtering the payload and then mapping over it to display the legend.
  
  For donut charts, we use dataColorMapping directly instead of payload because:
  - When legend items are clicked, the donut data gets filtered
  - This causes the payload to lose the filtered items
  - But we need all legend items to remain visible so users can toggle them back
  - dataColorMapping always contains all the original data keys
  */
  const isVerticalLayout = layout === 'vertical';
  const isClickable =
    chartName === 'line' || chartName === 'area' || chartName === 'bar' || chartName === 'donut';
  // On top, the legend is left-aligned. An item has no side padding, so the first swatch
  // starts at the left edge of the chart.
  const isTop = legendPlacement === 'top' && !isVerticalLayout;
  // A donut keeps its legend centred on top, so the ring and the legend are one group.
  const isLeftAligned = isTop && chartName !== 'donut';
  const renderLegend = (items: React.ReactNode): JSX.Element => {
    const legend = (
      <Box
        display="flex"
        justifyContent={isLeftAligned ? 'flex-start' : 'center'}
        // spacing.4 between two items in a row. No row gap: the 4px padding above and below each
        // item leaves spacing.3 between two rows of text.
        columnGap="spacing.4"
        rowGap="spacing.0"
        flexDirection={isVerticalLayout ? 'column' : 'row'}
        width={isVerticalLayout ? '100%' : 'auto'}
        flexWrap="wrap"
      >
        {items}
      </Box>
    );
    return isTop ? <div data-blade-legend-placement="top">{legend}</div> : legend;
  };

  // For donut charts, generate legend entries from dataColorMapping (which has all keys)
  if (chartName === 'donut' && dataColorMapping) {
    const donutLegendEntries = Object.keys(dataColorMapping).map((key) => ({
      value: key, // The sanitized name
      dataKey: key,
      color: dataColorMapping[key].colorToken,
    }));

    if (donutLegendEntries.length === 0) {
      return null;
    }

    return renderLegend(
      donutLegendEntries.map((entry, index) => (
        <LegendItem
          entry={entry}
          index={index}
          key={`item-${index}`}
          isSelected={selectedDataKeys.includes(entry.dataKey)}
          onClick={onClick}
          isClickable={isClickable}
        />
      )),
    );
  }

  // For other chart types, use the payload from recharts
  const filteredPayload = (payload ?? []).filter(
    (entry) => entry?.payload?.legendType !== 'none' && entry?.type !== 'none',
  );

  // Nothing to render — no real series and no reference band(s).
  if (filteredPayload.length === 0 && (!referenceBands || referenceBands.length === 0)) {
    return null;
  }

  return renderLegend(
    <>
      {filteredPayload.map((entry, index) => (
        <LegendItem
          entry={entry}
          index={index}
          key={`item-${index}`}
          isSelected={selectedDataKeys.includes(entry.dataKey)}
          onClick={onClick}
          isClickable={isClickable}
        />
      ))}
      {/* Static swatch for the reference band (not a toggleable series). */}
      <ReferenceBandLegendSwatch />
    </>,
  );
};

/** Donut: where the legend box starts, so the ring and the legend are one group. */
type LegendGroupPosition = { top?: number; bottom?: number; left?: number; right?: number };

const ChartLegendBody: React.FC<ChartLegendProps & LegendGroupPosition> = ({
  selectedDataKeys: selectedDataKeysProp,
  defaultSelectedDataKeys,
  onSelectedDataKeysChange,
  // The wrapper reads `placement` and `gap` from the ChartLegend child into the context.
  placement,
  gap: _gap,
  top: groupTop,
  bottom: groupBottom,
  left: groupLeft,
  right: groupRight,
  ...props
}) => {
  const { theme } = useTheme();
  const {
    dataColorMapping,
    setSelectedDataKeys,
    legendPlacement,
    legendGap: legendGapToken = 'spacing.5',
    chartName,
    yLabelPosition,
    yGridlines = true,
    isVerticalBar = false,
    hasYLabels = true,
  } = useCommonChartComponentsContext();
  const isDonut = chartName === 'donut';
  // Donut: `left` and `right` put the legend in a column beside the ring. Other charts show the
  // legend at the bottom: the wrapper already resolves it, and this guard keeps it so.
  const sidePlacement =
    isDonut && (legendPlacement === 'left' || legendPlacement === 'right')
      ? legendPlacement
      : undefined;
  const isTop = legendPlacement === 'top' && props.layout !== 'vertical';
  // `placement` wins over recharts' `verticalAlign`, and a donut `left` or `right` over `align`.
  const hasOwnPlacement = placement !== undefined;
  useWarnOverriddenRechartsProps(
    [
      {
        bladeProp: 'placement',
        rechartsProp: 'verticalAlign',
        isBothSet: hasOwnPlacement && props.verticalAlign !== undefined,
      },
      {
        bladeProp: `placement="${placement}"`,
        rechartsProp: 'align',
        isBothSet: hasOwnPlacement && sidePlacement !== undefined && props.align !== undefined,
      },
    ],
    'ChartLegend',
  );
  React.useEffect(() => {
    if (isDonut || (placement !== 'left' && placement !== 'right')) return;
    logger({
      type: 'warn',
      moduleName: 'ChartLegend',
      message: `placement="${placement}" works on a donut only. The legend shows at the bottom.`,
    });
  }, [isDonut, placement]);
  // The gap between the legend and the chart: `legendGap` (spacing.5 by default) from the legend
  // items to the nearest chart element.
  const getLegendGap = (): number => {
    const gap = getIn(theme, legendGapToken) as number;
    // At the bottom, the X labels are the nearest element: the X axis ends at their bottom.
    // A donut has no axes.
    if (!isTop || isDonut) return gap;
    const fontSize = theme.typography.fonts.size[75];
    // On top, the top gridline is the nearest element, unless a Y label is nearer.
    // A hidden Y axis draws no label column, so no label sits above the top gridline.
    if ((yLabelPosition === 'left' || yLabelPosition === 'right') && !isVerticalBar && hasYLabels) {
      // A label in a column is centred on the top gridline. Its box starts one ascent above its
      // baseline, which sits half a cap height under the gridline.
      return gap + Math.ceil((X_LABEL_ASCENT_EM - Y_LABEL_HALF_CAP_EM) * fontSize);
    }
    if (yLabelPosition === 'overlap' && !yGridlines) {
      // No gridline: the top label is the nearest element. Its cap top sits spacing.3 under the
      // top of the plot, and its box starts one ascent less the cap height above that.
      return Math.max(
        0,
        gap - Math.floor(theme.spacing[3] - (X_LABEL_ASCENT_EM - CAP_HEIGHT_EM) * fontSize),
      );
    }
    return gap;
  };
  const legendGap = getLegendGap();
  const hasUserInteractedRef = React.useRef(false);
  const isControlled = selectedDataKeysProp !== undefined;
  const shouldAutoSelectAllDataKeys = !isControlled && defaultSelectedDataKeys === undefined;

  // Get all available dataKeys from the chart
  const allDataKeys = React.useMemo(() => Object.keys(dataColorMapping ?? {}), [dataColorMapping]);

  // Use controllable state for selected keys
  const [selectedKeysArray, setSelectedKeysArray] = useControllableState({
    value: selectedDataKeysProp,
    defaultValue: defaultSelectedDataKeys ?? allDataKeys,
  });

  React.useEffect(() => {
    if (!shouldAutoSelectAllDataKeys || hasUserInteractedRef.current || allDataKeys.length === 0) {
      return;
    }

    const isSelectedStateInSync =
      selectedKeysArray.length === allDataKeys.length &&
      allDataKeys.every((dataKey) => selectedKeysArray.includes(dataKey));

    if (!isSelectedStateInSync) {
      setSelectedKeysArray(() => [...allDataKeys], true);
    }
  }, [allDataKeys, selectedKeysArray, setSelectedKeysArray, shouldAutoSelectAllDataKeys]);

  // Reset selection when allDataKeys completely changes (e.g., when nameKey prop changes)
  // This detects when none of the currently selected keys exist in the new data keys
  React.useEffect(() => {
    if (allDataKeys.length > 0 && selectedKeysArray.length > 0) {
      const hasOverlap = selectedKeysArray.some((key) => allDataKeys.includes(key));
      if (!hasOverlap) {
        // The data keys have completely changed, reset to all keys
        setSelectedKeysArray(() => [...allDataKeys]);
      }
    }
  }, [allDataKeys, selectedKeysArray, setSelectedKeysArray]);

  // Sync selectedDataKeys to context's selectedDataKeys
  React.useEffect(() => {
    setSelectedDataKeys?.(selectedKeysArray);
  }, [selectedKeysArray, setSelectedDataKeys]);

  // Handle toggle
  const handleClick = React.useCallback(
    (dataKey: string) => {
      hasUserInteractedRef.current = true;
      const newSelectedKeys = selectedKeysArray.includes(dataKey)
        ? selectedKeysArray.filter((key) => key !== dataKey)
        : [...selectedKeysArray, dataKey];

      setSelectedKeysArray(() => newSelectedKeys);
      onSelectedDataKeysChange?.({ dataKey, selectedKeysArray: newSelectedKeys });
    },
    [setSelectedKeysArray, selectedKeysArray, onSelectedDataKeysChange],
  );

  const getGapStyle = (): React.CSSProperties => {
    if (sidePlacement === 'right') return { paddingLeft: legendGap };
    if (sidePlacement === 'left') return { paddingRight: legendGap };
    // On top: the gap sits under the legend. A chart with axes starts it at the left edge.
    if (isTop)
      return isDonut ? { paddingBottom: legendGap } : { paddingBottom: legendGap, left: 0 };
    return { paddingTop: legendGap };
  };
  const groupPosition = Object.fromEntries(
    Object.entries({
      top: groupTop,
      bottom: groupBottom,
      left: groupLeft,
      right: groupRight,
    }).filter(([, value]) => value !== undefined),
  );
  const layout = sidePlacement ? 'vertical' : props.layout;
  const getAlign = (): 'left' | 'center' | 'right' => {
    if (sidePlacement) return sidePlacement;
    return isTop && !isDonut ? 'left' : 'center';
  };

  return (
    <RechartsLegend
      // recharts measures the legend only when its items change. A new gap or side remounts it,
      // so the plot moves to the new gap.
      key={`legend-gap-${legendGap}-${sidePlacement ?? ''}`}
      wrapperStyle={{
        fontFamily: theme.typography.fonts.family.text,
        fontSize: theme.typography.fonts.size[100],
        color: theme.colors.surface.text.gray.normal,
        ...getGapStyle(),
        ...groupPosition,
      }}
      // recharts 3 sorts legend items by name. Keep the order the series are drawn in, so the
      // legend reads in the same order as the bars, lines and areas. A prop on ChartLegend wins.
      itemSorter={null}
      content={
        <CustomSquareLegend
          layout={layout ?? 'horizontal'}
          selectedDataKeys={selectedKeysArray}
          onClick={handleClick}
        />
      }
      {...props}
      // A prop on ChartLegend wins, as before, unless a donut puts the legend at a side.
      {...(layout !== undefined ? { layout } : {})}
      align={sidePlacement ?? props.align ?? getAlign()}
      verticalAlign={
        (hasOwnPlacement ? undefined : props.verticalAlign) ??
        (layout === 'vertical' ? 'middle' : isTop ? 'top' : 'bottom')
      }
    />
  );
};

// usePlotArea gives a new object on each store change. The memo renders the legend again only
// when a position or a prop changes.
const ChartLegendBodyMemo = React.memo(ChartLegendBody);

/**
 * Donut: the legend box starts at the edge of the ring, so the ring and the legend are one
 * group, centred in the box, with `legendGap` between them.
 */
const DonutGroupLegend: React.FC<ChartLegendProps> = (props) => {
  const { legendPlacement = 'bottom', donutRadius } = useCommonChartComponentsContext();
  const plotArea = usePlotArea();
  const chartWidth = useChartWidth();
  const chartHeight = useChartHeight();
  const isGrouped =
    props.layout !== 'vertical' || legendPlacement === 'left' || legendPlacement === 'right';
  const position =
    isGrouped && plotArea && chartWidth && chartHeight
      ? getDonutLegendPosition({
          plotArea,
          radius: donutRadius,
          chartWidth,
          chartHeight,
          placement: legendPlacement,
        })
      : {};
  return <ChartLegendBodyMemo {...props} {...position} />;
};

const _ChartLegend: React.FC<ChartLegendProps> = (props) => {
  const { chartName } = useCommonChartComponentsContext();
  if (chartName === 'donut') return <DonutGroupLegend {...props} />;
  return <ChartLegendBody {...props} />;
};

const ChartLegend = assignWithoutSideEffects(_ChartLegend, {
  componentId: componentId.chartLegend,
});

const CustomReferenceLabel = ({
  viewBox,
  value,
  isVertical,
}: {
  viewBox?: { x: number; y: number; width: number };
  value: string | undefined;
  isVertical: boolean;
}): JSX.Element => {
  // Extract viewBox coordinates with fallback values to prevent undefined errors.
  // viewBox contains the positioning information for the reference line label from Recharts.
  const { x, y, width } = viewBox ?? { x: 0, y: 0, width: 0 };
  const { theme } = useTheme();

  // Calculate dynamic text width to ensure the background rectangle fits the text perfectly.
  // This prevents text overflow for long labels and avoids unnecessarily large rectangles for short text.
  // The function also handles text truncation with ellipsis if the text exceeds the maximum width.
  const { width: RECT_WIDTH, displayText } = value
    ? calculateTextWidth(value, theme)
    : { width: 80, displayText: value ?? '' };

  const rect_x = isVertical ? x + width - RECT_WIDTH / 2 : x + width - RECT_WIDTH;
  const rect_y = isVertical ? y : y - TEXT_BASELINE;
  // Text position with padding inside the rectangle
  const text_x = rect_x + PADDING_HORIZONTAL + (RECT_WIDTH - PADDING_HORIZONTAL * 2) / 2;
  const text_y = rect_y + PADDING_VERTICAL + TEXT_BASELINE; // +15 for text baseline

  return (
    <g>
      <rect
        x={rect_x}
        y={rect_y}
        width={RECT_WIDTH}
        height={RECT_HEIGHT}
        rx={theme.border.radius.medium}
        fill={theme.colors.surface.background.gray.subtle}
        stroke={theme.colors.surface.border.gray.muted}
        strokeWidth="1"
      />
      <text
        x={text_x}
        y={text_y}
        textAnchor="middle"
        fill={theme.colors.surface.text.gray.normal}
        fontSize={theme.typography.fonts.size[50]}
        fontFamily={theme.typography.fonts.family.text}
        fontWeight={theme.typography.fonts.weight.medium}
        letterSpacing={theme.typography.letterSpacings[100]}
      >
        {displayText}
      </text>
    </g>
  );
};

const ChartReferenceLine: React.FC<ChartReferenceLineProps> = ({ label, x, y }) => {
  const { theme } = useTheme();
  return (
    <RechartsReferenceLine
      stroke={theme.colors.data.background.categorical.gray.intense}
      strokeWidth={2}
      strokeDasharray="4 4"
      label={<CustomReferenceLabel value={label} isVertical={Boolean(x)} />}
      x={x}
      y={y}
    />
  );
};

/**
 * Reference band. Renders two invisible bound lines (`lowerDataKey` / `upperDataKey`) so
 * Recharts computes their geometry and folds them into the y-domain; ChartLineWrapper then reads
 * those curves and paints the shaded band between them (a data-driven range that varies per point,
 * unlike Recharts' fixed-rectangle `ReferenceArea`). The band's fill + legend swatch are handled by
 * the wrapper and the shared legend via context.
 */
const _ChartReferenceBand: React.FC<ChartReferenceBandProps> = ({ lowerDataKey, upperDataKey }) => {
  return (
    <>
      <RechartsLine
        className={REFERENCE_BAND_LOWER_CLASS}
        type="monotone"
        dataKey={lowerDataKey}
        stroke="transparent"
        strokeWidth={1}
        dot={false}
        activeDot={false}
        connectNulls
        legendType="none"
        tooltipType="none"
        isAnimationActive={false}
      />
      <RechartsLine
        className={REFERENCE_BAND_UPPER_CLASS}
        type="monotone"
        dataKey={upperDataKey}
        stroke="transparent"
        strokeWidth={1}
        dot={false}
        activeDot={false}
        connectNulls
        legendType="none"
        tooltipType="none"
        isAnimationActive={false}
      />
    </>
  );
};

const ChartReferenceBand = assignWithoutSideEffects(_ChartReferenceBand, {
  componentId: componentId.chartReferenceBand,
});

export {
  ChartXAxis,
  ChartYAxis,
  ChartCartesianGrid,
  ChartLegend,
  ChartTooltip,
  ChartReferenceLine,
  ChartReferenceBand,
  getChartColor,
  ChartPlotBorder,
};
