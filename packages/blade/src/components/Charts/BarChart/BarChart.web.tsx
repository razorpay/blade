import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  BarChart as RechartsBarChart,
  Bar as RechartsBar,
  Line as RechartsLine,
  Customized as RechartsCustomized,
  ResponsiveContainer as RechartsResponsiveContainer,
  usePlotArea,
} from 'recharts';
import { useChartsColorTheme, assignDataColorMapping } from '../utils';
import { CommonChartComponentsContext } from '../CommonChartComponents';
import type {
  DataColorMapping,
  SecondaryLabelMap,
  ChartXAxisProps,
} from '../CommonChartComponents';
import type { RangeMap, ChartReferenceBandProps } from '../CommonChartComponents/types';
import {
  CHART_FADE_OPACITY,
  CHART_MARGIN,
  componentId as commonComponentIds,
  REFERENCE_BAND_DEFAULT_NAME,
} from '../CommonChartComponents/tokens';
import {
  resolveChartDisplayOptions,
  readChildDisplayProps,
} from '../CommonChartComponents/chartDisplayOptions';
import { perLineBandClass } from '../utils/referenceBandUtils';
import { BarChartContext, useBarChartContext } from './BarChartContext';
import { useBarReferenceBand } from './useBarReferenceBand';
import type { ChartBarProps, ChartBarWrapperProps } from './types';
import {
  componentIds,
  BAR_CHART_CORNER_RADIUS,
  BAR_GAP,
  BAR_MAX_SIZE,
  HORIZONTAL_BAR_MAX_SIZE,
  barSeriesClass,
  BAR_RANGE_DEFAULT_NAME,
} from './tokens';
import {
  getBarGradient,
  getBarPath,
  getBarSize,
  getBarValueEnd,
  getStackPosition,
} from './barShape';
import type { BarValueEnd } from './barShape';
import getIn from '~utils/lodashButBetter/get';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import isNumber from '~utils/lodashButBetter/isNumber';
import type { DataAnalyticsAttribute, TestID } from '~utils/types';
import { metaAttribute } from '~utils/metaAttribute';
import { useTheme } from '~components/BladeProvider';
import { ChartSurface } from '../CommonChartComponents/ChartSurface';
import { ChartPlotBorder } from '../CommonChartComponents/CommonChartComponents.web';
import BaseBox from '~components/Box/BaseBox';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { getComponentId } from '~utils/isValidAllowedChildren';
import { useGradientNamespace } from '../utils/useGradientNamespace';
import { useEasedFade, useFadeMemory } from '../utils/useEasedFade';
import type { FadeMemory } from '../utils/useEasedFade';

type RechartsShapeProps = {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  index: number;
  value?: number | [number, number];
  payload?: Record<string, unknown>;
};

// One bar's fill. Its fade eases when the hover changes (see `useEasedFade`).
const BarFill = ({
  d,
  fill,
  fillOpacity,
  barIndex,
  fadeMemory,
}: {
  d: string;
  fill: string;
  fillOpacity: number;
  barIndex: number;
  fadeMemory: FadeMemory;
}): React.ReactElement => {
  const ref = useEasedFade<SVGPathElement>({
    memory: fadeMemory,
    markKey: barIndex,
    opacity: fillOpacity,
    cssProperty: 'fillOpacity',
  });
  return <path ref={ref} d={d} fill={fill} fillOpacity={fillOpacity} />;
};

// A recharts bar that is sized to sit `BAR_GAP` from the next one (see `getBarSize`). It is its own
// component because `usePlotArea` can give a new object on any chart update: only this renders
// again then, and recharts' memoised bar stops there unless the size changed.
const SizedBar = ({
  barSize,
  ...rest
}: React.ComponentProps<typeof RechartsBar>): React.ReactElement => {
  const { layout, barsPerGroup = 1, categoryCount = 0 } = useBarChartContext();
  const plotArea = usePlotArea();
  const isHorizontalBar = layout === 'vertical';
  const fittedSize = plotArea
    ? getBarSize({
        plotSize: isHorizontalBar ? plotArea.height : plotArea.width,
        categoryCount,
        barsPerGroup,
        isHorizontalBar,
      })
    : undefined;
  return <RechartsBar {...rest} barSize={barSize ?? fittedSize} />;
};

// Bar component - resolves Blade color tokens to actual colors
const _ChartBar: React.FC<ChartBarProps> = React.memo(
  ({
    color,
    name,
    dataKey,
    activeBar = false,
    label = false,
    showLegend = true,
    hide,
    _index = 0,
    // `rangeLowerDataKey` / `rangeUpperDataKey` drive this bar's invisible bound series below. The
    // remaining range-* props are consumed by ChartBarWrapper's band layer / tooltip / legend; they
    // must be destructured out here so they don't leak onto the underlying Recharts <Bar>.
    rangeLowerDataKey,
    rangeUpperDataKey,
    /* eslint-disable @typescript-eslint/no-unused-vars */
    rangeName,
    rangeColor,
    showRangeLegend,
    /* eslint-enable @typescript-eslint/no-unused-vars */
    ...rest
  }) => {
    const { theme } = useTheme();
    const {
      layout,
      activeIndex,
      colorTheme: _colorTheme,
      totalBars,
      hoveredDataKey,
      setHoveredBar,
      hasReferenceBand,
      stackDataKeys,
    } = useBarChartContext();
    const defaultColorArray = useChartsColorTheme({
      colorTheme: _colorTheme,
      chartName: 'bar',
      chartDataIndicators: totalBars,
    });
    const fill = getIn(theme.colors, color ?? defaultColorArray[_index]);
    // One gradient per value end, shared by all of this series' bars: each bar fills it in its own
    // box. The ids must not clash with another chart on the page.
    const gradientNamespace = useGradientNamespace('bar');
    const isHorizontalBar = layout === 'vertical';
    const valueEnds: BarValueEnd[] = isHorizontalBar ? ['right', 'left'] : ['top', 'bottom'];
    const stackId = rest.stackId === undefined ? undefined : String(rest.stackId);

    const animationBegin = theme.motion.duration.gentle;
    const animationDuration = theme.motion.duration.gentle;

    /**
     * We need to control the animation of the bar.
     * Recharts tries to animate bar when tooltip is hovered. we don't need that.
     * So we need to control the animation of the bar.
     * we currently need it for entry , exit and when a bar is hidden only.
     */

    const shouldAnimatedBar = useRef(true);

    useEffect(() => {
      shouldAnimatedBar.current = true;
    }, [hide]);

    // When this bar declares a range, render two invisible bound series so Recharts computes their
    // geometry and folds the range into the y-domain (otherwise a range taller than the bars would
    // be clipped). ChartBarWrapper's band layer reads these by className and fills between them.
    //
    // These are <Line>s rather than <Bar>s deliberately: Recharts allocates a slot per bar series
    // inside each category group, so two extra invisible bars would shrink and shift the real ones.
    // The band layer finds this series' bars by className, and the bound series by their own
    // classNames. All three are derived from the dataKey, which recharts types as
    // `string | number | ((obj) => any)` — only a string can be sanitized into a className, so a
    // numeric or function dataKey opts out of the band rather than throwing on `.replace`.
    const seriesKey = typeof dataKey === 'string' ? dataKey : null;
    const hasRange = Boolean(seriesKey && rangeLowerDataKey && rangeUpperDataKey);

    const updateHoveredBar = useCallback(
      (bar: { dataKey: string; index: number } | null) => {
        if (!hide) {
          setHoveredBar?.(bar);
        }
      },
      [hide, setHoveredBar],
    );

    // Per-series hover only means something when there is a band to reveal. Left ungated it would
    // change the hover behaviour of every bar chart already in production, and re-render the
    // wrapper on every bar hover, for no visible benefit.
    const isSeriesHoverEnabled = Boolean(hasReferenceBand && seriesKey);

    const isOtherSeriesHovered =
      isSeriesHoverEnabled && typeof hoveredDataKey === 'string' && hoveredDataKey !== seriesKey;
    const fadeMemory = useFadeMemory();

    const boundSeries = hasRange ? (
      <>
        <RechartsLine
          key={`band-${seriesKey}-lower`}
          className={perLineBandClass(seriesKey!, 'lower')}
          dataKey={rangeLowerDataKey}
          stroke="transparent"
          strokeWidth={1}
          dot={false}
          activeDot={false}
          connectNulls
          legendType="none"
          tooltipType="none"
          isAnimationActive={false}
          hide={hide}
        />
        <RechartsLine
          key={`band-${seriesKey}-upper`}
          className={perLineBandClass(seriesKey!, 'upper')}
          dataKey={rangeUpperDataKey}
          stroke="transparent"
          strokeWidth={1}
          dot={false}
          activeDot={false}
          connectNulls
          legendType="none"
          tooltipType="none"
          isAnimationActive={false}
          hide={hide}
        />
      </>
    ) : null;

    return (
      <>
        <defs>
          {valueEnds.map((valueEnd) => {
            const { baseOpacity, ...vector } = getBarGradient(valueEnd);
            return (
              <linearGradient key={valueEnd} id={`${gradientNamespace}-${valueEnd}`} {...vector}>
                <stop offset="0" stopColor={fill} />
                <stop offset="1" stopColor={fill} stopOpacity={baseOpacity} />
              </linearGradient>
            );
          })}
        </defs>
        {boundSeries}
        <SizedBar
          {...rest}
          className={seriesKey ? barSeriesClass(seriesKey) : undefined}
          fill={fill}
          legendType={showLegend ? 'rect' : 'none'}
          activeBar={activeBar}
          label={label}
          animationBegin={animationBegin}
          animationDuration={animationDuration}
          animationEasing="linear"
          dataKey={dataKey}
          name={name}
          key={`${dataKey}-${_index}-${name}`}
          hide={hide}
          isAnimationActive={shouldAnimatedBar.current}
          onAnimationStart={() => {
            shouldAnimatedBar.current = true;
          }}
          onAnimationEnd={() => {
            shouldAnimatedBar.current = false;
          }}
          onMouseEnter={
            isSeriesHoverEnabled
              ? (_data: unknown, barIndex: number) =>
                  updateHoveredBar({ dataKey: seriesKey!, index: barIndex })
              : undefined
          }
          onMouseLeave={isSeriesHoverEnabled ? () => updateHoveredBar(null) : undefined}
          shape={(props: unknown) => {
            const {
              x,
              y,
              width,
              height,
              index: barIndex,
              value: rawValue,
              payload,
            } = props as RechartsShapeProps;
            // Two independent fades meet here: which category is hovered (activeIndex) and which
            // series is hovered (hoveredDataKey).
            //
            // They are combined with `min`, not multiplied. A bar is either de-emphasised or it
            // isn't — being de-emphasised on both axes at once shouldn't compound, which would put
            // it at 0.24 * 0.24, about 0.06, and render it effectively invisible.
            const categoryOpacity = isNumber(activeIndex)
              ? barIndex === activeIndex
                ? 1
                : CHART_FADE_OPACITY
              : 1;
            const seriesOpacity = isOtherSeriesHovered ? CHART_FADE_OPACITY : 1;
            const fillOpacity = Math.min(categoryOpacity, seriesOpacity);
            const value = Array.isArray(rawValue) ? rawValue[1] - rawValue[0] : rawValue ?? 0;
            const valueEnd = getBarValueEnd({ isHorizontalBar, isNegative: value < 0 });

            // A stacked segment leaves a gap under it unless it is the base, and only the outer
            // segment is rounded. A bar that is not stacked is both.
            const { isBase, isOuter } =
              stackId && seriesKey
                ? getStackPosition({
                    dataKey: seriesKey,
                    stackDataKeys: stackDataKeys?.[stackId] ?? [seriesKey],
                    row: payload,
                  })
                : { isBase: true, isOuter: true };
            const path = getBarPath({
              x,
              y,
              width,
              height,
              radius: isOuter ? BAR_CHART_CORNER_RADIUS : 0,
              valueEnd,
              baseGap: isBase ? 0 : BAR_GAP,
            });
            // Every bar, an empty one too, carries recharts' x and width for it: the reference band
            // reads the bar centres off these, one per data row.
            return (
              <g data-bar-x={x} data-bar-width={width}>
                {path ? (
                  <BarFill
                    d={path}
                    fill={`url(#${gradientNamespace}-${valueEnd})`}
                    fillOpacity={fillOpacity}
                    barIndex={barIndex}
                    fadeMemory={fadeMemory}
                  />
                ) : null}
              </g>
            );
          }}
        />
      </>
    );
  },
);

const ChartBar = assignWithoutSideEffects(_ChartBar, {
  componentId: componentIds.chartBar,
});

// BarChart wrapper with default margin, auto-color assignment, and max bars guard
const ChartBarWrapper: React.FC<ChartBarWrapperProps & TestID & DataAnalyticsAttribute> = ({
  children,
  colorTheme = 'categorical',
  layout = 'horizontal',
  valueFormat,
  testID,
  data = [],
  ...restProps
}) => {
  // The display options sit on the children: ChartCartesianGrid, ChartYAxis and ChartLegend. A
  // vertical bar chart has its categories on the Y axis, so it keeps a `left` column for its
  // category names.
  // Bars would hide `overlap` labels, so a bar chart shows them as `left`.
  const display = resolveChartDisplayOptions(readChildDisplayProps(children), {
    isVerticalBar: layout === 'vertical',
    isBar: true,
  });
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  // The hovered bar: its series (fades the others, decides which reference band is revealed) and
  // its category index (positions the shaded column).
  const [hoveredBar, setHoveredBar] = useState<{ dataKey: string; index: number } | null>(null);
  const hoveredDataKey = hoveredBar?.dataKey ?? null;
  const hoveredBarIndex = hoveredBar?.index ?? null;

  // State to track which bars are currently selected (visible)
  const [selectedDataKeys, setSelectedDataKeys] = useState<string[] | undefined>(undefined);

  // The band layer measures the rendered chart, so the container needs a ref.
  const containerRef = useRef<HTMLDivElement>(null);

  const themeColors = useChartsColorTheme({
    colorTheme,
    chartName: 'bar',
  });

  const {
    barChartModifiedChildrens,
    totalBars,
    dataColorMapping,
    secondaryDataKey,
  } = React.useMemo(() => {
    const childrenArray = React.Children.toArray(children);
    const dataColorMapping: DataColorMapping = {};

    // Count ChartBar components
    const totalBars = childrenArray.filter(
      (child): child is React.ReactElement =>
        React.isValidElement(child) && getComponentId(child) === componentIds.chartBar,
    ).length;

    // Find ChartXAxis and extract secondaryDataKey
    let secondaryDataKey: string | undefined;
    for (const child of childrenArray) {
      if (React.isValidElement(child) && getComponentId(child) === commonComponentIds.chartXAxis) {
        secondaryDataKey = (child.props as ChartXAxisProps)?.secondaryDataKey;
        break;
      }
    }

    let BarChartIndex = 0;
    /**
     * We check to check child of ChartBarWrapper. if they have any custom color we store that.
     * We need these mapping because colors of tooltip & legend is determine based on this
     *  recharts do provide a color but it is hex code and we need blade color token .
     */
    const modifiedChildren = React.Children.map(children, (child) => {
      if (React.isValidElement(child) && getComponentId(child) === componentIds.chartBar) {
        const childColor = child?.props?.color;
        const dataKey = (child?.props as ChartBarProps)?.dataKey as string;
        if (dataKey) {
          //  assign  colors to the dataColorMapping, if no color is assigned  we assign color in `assignDataColorMapping`
          dataColorMapping[dataKey] = {
            colorToken: childColor,
            isCustomColor: Boolean(childColor),
          };
        }
        // Pass hide prop based on whether this bar's dataKey is NOT in selectedDataKeys
        // If selectedDataKeys is undefined, show all bars (default behavior)
        return React.cloneElement(child, {
          _index: BarChartIndex++,
          hide: selectedDataKeys ? !selectedDataKeys.includes(dataKey) : false,
        } as Partial<ChartBarProps>);
      }
      return child;
    });
    assignDataColorMapping(dataColorMapping, themeColors);

    return {
      barChartModifiedChildrens: modifiedChildren,
      totalBars,
      dataColorMapping,
      secondaryDataKey,
    };
  }, [children, themeColors, selectedDataKeys]);

  // Build secondary label map internally from ChartXAxis's secondaryDataKey prop
  const secondaryLabelMap = React.useMemo<SecondaryLabelMap | undefined>(() => {
    if (!secondaryDataKey || !data) return undefined;
    const map: SecondaryLabelMap = {};
    data.forEach((item, index) => {
      map[index] = item[secondaryDataKey] as string | number | undefined;
    });
    return map;
  }, [data, secondaryDataKey]);

  const { hasReferenceBand, renderReferenceBands, referenceBandLegendInfos } = useBarReferenceBand({
    children,
    data,
    containerRef,
    dataColorMapping,
    hoveredDataKey,
    hoveredBarIndex,
    selectedDataKeys,
    layout,
  });

  // Map of bar dataKey -> its range keys, so the shared tooltip can show the range alongside the
  // bar's own value. A bar's own `range*` props win; otherwise a standalone <ChartReferenceBand>
  // applies, since that band is the comparison range for every bar in the chart.
  const rangeMap = useMemo<RangeMap>(() => {
    const map: RangeMap = {};
    let chartLevelRange: RangeMap[string] | undefined;
    const barDataKeys: string[] = [];

    React.Children.forEach(children, (child) => {
      if (!React.isValidElement(child)) return;
      const id = getComponentId(child);

      if (id === commonComponentIds.chartReferenceBand) {
        const props = child.props as ChartReferenceBandProps;
        chartLevelRange = {
          rangeLowerDataKey: props.lowerDataKey,
          rangeUpperDataKey: props.upperDataKey,
          // Defaulted here, not left to the tooltip's own fallback: the legend reads this name
          // through the band layer and the tooltip reads it through `rangeMap`, so an undefined
          // name would leave the same band labelled differently in the two places.
          rangeName: props.name ?? REFERENCE_BAND_DEFAULT_NAME,
        };
        return;
      }

      if (id === componentIds.chartBar) {
        const props = child.props as ChartBarProps;
        // Keyed by dataKey, so only a string one can take part — see `seriesKey` in _ChartBar.
        const dataKey = typeof props.dataKey === 'string' ? props.dataKey : null;
        if (!dataKey) return;
        barDataKeys.push(dataKey);
        if (props.rangeLowerDataKey && props.rangeUpperDataKey) {
          map[dataKey] = {
            rangeLowerDataKey: props.rangeLowerDataKey,
            rangeUpperDataKey: props.rangeUpperDataKey,
            // Same default the legend applies — see the standalone band above.
            rangeName: props.rangeName ?? BAR_RANGE_DEFAULT_NAME,
          };
        }
      }
    });

    if (chartLevelRange) {
      barDataKeys.forEach((dataKey) => {
        if (!map[dataKey]) map[dataKey] = chartLevelRange!;
      });
    }

    return map;
  }, [children]);

  // The visible series of each stack, from the base out: a stacked bar reads it to know which
  // segment is its base and which is outer.
  // `children` is a new object on each render of the parent, so the stacks are compared by value:
  // the context, and every memoised series with it, changes only when the stacks do.
  const stackSignature = useMemo(() => {
    const stacks: Record<string, string[]> = {};
    React.Children.forEach(children, (child) => {
      if (!React.isValidElement(child) || getComponentId(child) !== componentIds.chartBar) return;
      const { stackId, dataKey } = child.props as ChartBarProps;
      if (stackId === undefined || typeof dataKey !== 'string') return;
      if (selectedDataKeys && !selectedDataKeys.includes(dataKey)) return;
      const key = String(stackId);
      stacks[key] = [...(stacks[key] ?? []), dataKey];
    });
    return JSON.stringify(stacks);
  }, [children, selectedDataKeys]);
  const stackDataKeys = useMemo(() => JSON.parse(stackSignature) as Record<string, string[]>, [
    stackSignature,
  ]);

  // A stack takes one place in the group, and a bar hidden from the legend takes none.
  const barsPerGroup = useMemo(() => {
    const places = new Set<string | number>();
    React.Children.forEach(children, (child, index) => {
      if (!React.isValidElement(child) || getComponentId(child) !== componentIds.chartBar) return;
      const { stackId, dataKey } = child.props as ChartBarProps;
      if (selectedDataKeys && !selectedDataKeys.includes(dataKey as string)) return;
      places.add(stackId === undefined ? index : `stack-${stackId}`);
    });
    return places.size;
  }, [children, selectedDataKeys]);
  const categoryCount = data?.length ?? 0;

  const barChartContextValue = useMemo(
    () => ({
      layout,
      activeIndex,
      colorTheme,
      totalBars,
      hoveredDataKey,
      hoveredBarIndex,
      setHoveredBar,
      hasReferenceBand,
      stackDataKeys,
      barsPerGroup,
      categoryCount,
    }),
    [
      layout,
      activeIndex,
      colorTheme,
      totalBars,
      hoveredDataKey,
      hoveredBarIndex,
      hasReferenceBand,
      stackDataKeys,
      barsPerGroup,
      categoryCount,
    ],
  );

  const responsiveContainer = (
    <RechartsResponsiveContainer width="100%" height="100%">
      <RechartsBarChart
        // Bars are at most 16px wide (20px for a horizontal bar), 4px apart within a group. The rest
        // of each category's space is the gap between groups. Each bar sets its own size to keep that
        // gap (see `SizedBar`); the maximum here is for when it can't.
        maxBarSize={layout === 'vertical' ? HORIZONTAL_BAR_MAX_SIZE : BAR_MAX_SIZE}
        barGap={BAR_GAP}
        onMouseMove={(state) => {
          setActiveIndex(state?.activeIndex ? Number(state?.activeIndex) : undefined);
        }}
        onMouseLeave={() => {
          setActiveIndex(undefined);
          setHoveredBar(null);
        }}
        layout={layout}
        data={data}
        margin={CHART_MARGIN}
      >
        {/* Painted first so the shaded band sits behind the bars. */}
        {hasReferenceBand ? <RechartsCustomized component={renderReferenceBands} /> : null}
        {barChartModifiedChildrens}
        {display.showBorder ? <ChartPlotBorder /> : null}
      </RechartsBarChart>
    </RechartsResponsiveContainer>
  );

  return (
    <CommonChartComponentsContext.Provider
      value={{
        chartName: 'bar',
        dataColorMapping,
        secondaryLabelMap,
        dataLength: data?.length,
        chartData: data,
        selectedDataKeys,
        setSelectedDataKeys,
        referenceBands: referenceBandLegendInfos,
        rangeMap,
        ...display,
        valueFormat,
      }}
    >
      <BaseBox
        ref={containerRef}
        {...metaAttribute({ name: 'bar-chart', testID })}
        {...makeAnalyticsAttribute(restProps)}
        width="100%"
        height="100%"
        {...restProps}
      >
        <BarChartContext.Provider value={barChartContextValue}>
          <ChartSurface showBorder={display.showBorder} yLabelPosition={display.yLabelPosition}>
            {responsiveContainer}
          </ChartSurface>
        </BarChartContext.Provider>
      </BaseBox>
    </CommonChartComponentsContext.Provider>
  );
};

export { ChartBarWrapper, ChartBar };
export type { ChartBarProps, ChartBarWrapperProps };
