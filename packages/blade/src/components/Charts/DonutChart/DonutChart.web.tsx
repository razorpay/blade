import React, { isValidElement, useMemo, useState, useRef, useEffect } from 'react';
import {
  PieChart as RechartsPieChart,
  Pie as RechartsPie,
  Cell as RechartsCell,
  ResponsiveContainer as RechartsResponsiveContainer,
  Label,
  usePlotArea,
} from 'recharts';
import { useChartsColorTheme, sanitizeString, assignDataColorMapping } from '../utils';
import { useGradientNamespace } from '../utils/useGradientNamespace';
import { useEasedFade, useFadeMemory } from '../utils/useEasedFade';
import type { FadeMemory } from '../utils/useEasedFade';
import {
  CHART_FADE_OPACITY,
  componentId as commonChartComponentId,
} from '../CommonChartComponents/tokens';
import {
  CommonChartComponentsContext,
  useCommonChartComponentsContext,
} from '../CommonChartComponents';
import type { ChartDonutLegendPlacement, DataColorMapping } from '../CommonChartComponents/types';
import type { ChartColorToken } from '../utils/types';
import {
  countChildrenOf,
  readChildDisplayProps,
  resolveChartDisplayOptions,
} from '../CommonChartComponents/chartDisplayOptions';
import type {
  ChartDonutWrapperProps,
  ChartDonutCellProps,
  ChartDonutProps,
  ChartRadius,
} from './types';
import {
  RADIUS_MAPPING,
  START_AND_END_ANGLES,
  componentId,
  CENTER_VALUE_FONT_SIZE,
  CENTER_LABEL_FONT_SIZE,
  CENTER_TEXT_DY,
} from './tokens';
import { DONUT_SLICE_STROKE, getDonutGradientStops, getDonutSlicePath } from './donutShape';
import type { DataAnalyticsAttribute, TestID } from '~utils/types';
import { metaAttribute } from '~utils/metaAttribute';
import getIn from '~utils/lodashButBetter/get';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { useTheme } from '~components/BladeProvider';
import BaseBox from '~components/Box/BaseBox';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { getComponentId } from '~utils/isValidAllowedChildren';
import { getDonutOuterRadius } from './donutLayout';

/** The slice props recharts hands a Pie `shape`, the ones the slice draws from. */
type DonutSectorShapeProps = {
  /** The slice's colour token, from its cell: recharts passes a cell's props on to its slice. */
  colorToken?: ChartColorToken;
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  opacity?: number;
};

/**
 * The slice's colour token, set on its recharts cell so recharts hands it to the slice shape, which
 * paints the gradient from it. recharts' Cell type has no such prop.
 */
const sliceColorProps = (colorToken: ChartColorToken): Record<string, unknown> => ({ colorToken });

// Cell component
const _Cell: React.FC<ChartDonutCellProps> = ({ ...rest }) => {
  return <RechartsCell {...rest} />;
};

const ChartDonutCell = assignWithoutSideEffects(_Cell, {
  componentId: componentId.cell,
});

const getTranslate = (
  legendLayout: 'horizontal' | 'vertical',
  legendAlignment: 'left' | 'right',
  legendWidth: number,
  legendHeight: number,
  legendPlacement: ChartDonutLegendPlacement = 'bottom',
): string => {
  if (legendLayout === 'vertical') {
    return `translate(calc(-50% + ${
      legendAlignment === 'right' ? -legendWidth / 2 : legendWidth / 2
    }px) ,  calc(-50%))`;
  }
  // The centre content moves away from the legend, by half its height.
  if (legendPlacement === 'top') {
    return `translate(-50%, calc(-50% + ${legendHeight / 2}px))`;
  }
  return `translate(-50%, calc(-50% - ${legendHeight / 2}px))`;
};

/**
 * Gets the item name from data based on nameKey.
 * nameKey can be a string (used as property key) or a function (called with data item).
 */
const getItemName = (
  item: Record<string, unknown> | undefined,
  nameKey: ChartDonutProps['nameKey'],
): unknown => {
  if (!item) return undefined;
  if (!nameKey) return item.name;
  if (typeof nameKey === 'function') return nameKey(item);
  return item[nameKey];
};

const ChartDonutWrapper: React.FC<ChartDonutWrapperProps & TestID & DataAnalyticsAttribute> = ({
  children,
  content,
  testID,
  valueFormat,
  ...restProps
}) => {
  const { theme } = useTheme();
  // `placement` and `gap` sit on the ChartLegend child.
  const { legendPlacement, legendGap } = resolveChartDisplayOptions(
    readChildDisplayProps(children),
    { isDonut: true },
  );
  // `left` and `right` put the legend in a column beside the ring.
  const isSideLegend = legendPlacement === 'left' || legendPlacement === 'right';
  // A ChartLegend child shows the legend. With none, the legend takes no room.
  const hasLegend = countChildrenOf(children, commonChartComponentId.chartLegend) > 0;
  // State to track which data keys are currently selected (visible)
  const [selectedDataKeys, setSelectedDataKeys] = useState<string[] | undefined>(undefined);

  // The ChartDonut child's props: its colour theme, radius and type shape the wrapper's colours, the
  // legend and the centre text.
  const donutChildProps = useMemo(() => {
    const donutChild = React.Children.toArray(children).find(
      (child) => getComponentId(child) === componentId.chartDonut,
    );
    return isValidElement(donutChild) ? (donutChild.props as ChartDonutProps) : undefined;
  }, [children]);
  const colorTheme = donutChildProps?.colorTheme ?? 'categorical';
  const pieChartRadius: ChartRadius = donutChildProps?.radius ?? 'medium';
  const donutType = donutChildProps?.type ?? 'circle';

  const themeColors = useChartsColorTheme({
    colorTheme,
    chartName: 'donut',
  });
  const [legendHeight, setLegendHeight] = useState(0);
  const [legendWidth, setLegendWidth] = useState(0);
  const chartRef = useRef<HTMLDivElement>(null);
  const isValuePresentInContent = content && typeof content === 'object' && 'value' in content;
  const isLabelPresentInContent = content && typeof content === 'object' && 'label' in content;

  useEffect(() => {
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          const legendWrapper = chartRef.current?.querySelector('.recharts-legend-wrapper');
          if (legendWrapper) {
            const height = legendWrapper.getBoundingClientRect().height;
            const width = legendWrapper.getBoundingClientRect().width;
            setLegendHeight(height);
            setLegendWidth(width);
          }
        }
      });
    });

    if (chartRef.current) {
      mutationObserver.observe(chartRef.current, { childList: true, subtree: true });
    }

    return () => {
      mutationObserver.disconnect();
    };
  }, []);

  const legendLayout = useMemo(() => {
    if (Array.isArray(children)) {
      const legendChild = children.find(
        (child) => getComponentId(child) === commonChartComponentId.chartLegend,
      );
      if (!legendChild || !isValidElement(legendChild)) {
        return 'horizontal';
      }
      return legendChild?.props?.layout || 'horizontal';
    }
    return 'horizontal';
  }, [children]);

  const legendAlignment = useMemo(() => {
    if (Array.isArray(children)) {
      const legendChild = children.find(
        (child) => getComponentId(child) === commonChartComponentId.chartLegend,
      );
      if (!legendChild || !isValidElement(legendChild)) {
        return 'right';
      }
      return legendChild?.props?.align || 'right';
    }
    return 'right';
  }, [children]);
  /**
   * We need to  check child of ChartDonutWrapper. if they have any custom color we store that.
   * We need these mapping because colors of tooltip & legend is determine based on this
   *  recharts do provide a color but it is hex code and we need blade color token .
   */

  const dataColorMapping = useMemo(() => {
    const dataColorMapping: DataColorMapping = {};
    if (Array.isArray(children)) {
      children.forEach((child) => {
        if (getComponentId(child) === componentId.chartDonut) {
          const data = (child as React.ReactElement<ChartDonutProps>).props.data;
          const nameKey = (child as React.ReactElement<ChartDonutProps>).props.nameKey;
          // Donut Chart can also have <Cell/>  which will come under donutChildren.
          const donutChildren = (child as React.ReactElement<ChartDonutProps>).props.children;
          if (Array.isArray(donutChildren)) {
            donutChildren.forEach((child, index) => {
              const itemName = getItemName(data[index], nameKey);
              if (getComponentId(child) === componentId.cell && itemName) {
                //  assign  colors to the dataColorMapping, if no color is assigned  we assign color in `assignDataColorMapping`

                dataColorMapping[sanitizeString(itemName as string)] = {
                  colorToken: child.props?.color,
                  isCustomColor: Boolean(child.props?.color),
                };
              }
            });
          } else {
            // if we don't have cell as child component then we can we directly assign theme colors
            data.forEach((item, index) => {
              const itemName = getItemName(item, nameKey);
              dataColorMapping[sanitizeString(itemName as string)] = {
                colorToken: themeColors[index],
                isCustomColor: false,
              };
            });
          }
        }
      });
    }
    assignDataColorMapping(dataColorMapping, themeColors);

    return dataColorMapping;
  }, [children, themeColors]);

  return (
    <CommonChartComponentsContext.Provider
      value={{
        chartName: 'donut',
        dataColorMapping,
        selectedDataKeys,
        setSelectedDataKeys,
        valueFormat,
        legendPlacement,
        legendGap,
        donutRadius: pieChartRadius,
      }}
    >
      <BaseBox
        ref={chartRef}
        {...metaAttribute({ name: 'donut-chart', testID })}
        {...makeAnalyticsAttribute(restProps)}
        width="100%"
        height="100%"
        {...restProps}
        position={isValidElement(content) ? 'relative' : undefined}
      >
        <RechartsResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            {children}
            {/* The figure sits above its label, the pair centred on the hole. */}
            {isValuePresentInContent && (
              <Label
                position="center"
                fill={theme.colors.surface.text.gray.normal}
                fontSize={theme.typography.fonts.size[CENTER_VALUE_FONT_SIZE]}
                fontFamily={theme.typography.fonts.family.heading}
                fontWeight={theme.typography.fonts.weight.semibold}
                letterSpacing={theme.typography.letterSpacings[100]}
                dy={
                  isLabelPresentInContent
                    ? CENTER_TEXT_DY[donutType].value.withLabel
                    : CENTER_TEXT_DY[donutType].value.alone
                }
              >
                {content?.value}
              </Label>
            )}
            {isLabelPresentInContent && (
              <Label
                position="center"
                fill={theme.colors.surface.text.gray.muted}
                fontSize={theme.typography.fonts.size[CENTER_LABEL_FONT_SIZE]}
                fontFamily={theme.typography.fonts.family.text}
                fontWeight={theme.typography.fonts.weight.regular}
                letterSpacing={theme.typography.letterSpacings[100]}
                dy={
                  isValuePresentInContent
                    ? CENTER_TEXT_DY[donutType].label.withValue
                    : CENTER_TEXT_DY[donutType].label.alone
                }
              >
                {content?.label}
              </Label>
            )}
          </RechartsPieChart>
        </RechartsResponsiveContainer>

        {isValidElement(content) && (
          <BaseBox
            position="absolute"
            top="50%"
            left="50%"
            transform={getTranslate(
              isSideLegend ? 'vertical' : legendLayout,
              isSideLegend ? legendPlacement : legendAlignment,
              // A chart with no legend takes no room. The last measure stays in state.
              hasLegend ? legendWidth : 0,
              hasLegend ? legendHeight : 0,
              legendPlacement,
            )}
            zIndex={10}
            textAlign="center"
          >
            {content}
          </BaseBox>
        )}
      </BaseBox>
    </CommonChartComponentsContext.Provider>
  );
};

/**
 * The body of ChartDonut. `fittedOuterRadius`: the outer radius that fits the plot area. The inner
 * radius keeps the ratio of the `radius` size.
 */
// One slice. Its hover fade eases (see `useEasedFade`), as Recharts redraws the slices on hover.
const DonutSlice = ({
  d,
  paint,
  opacity,
  sliceIndex,
  fadeMemory,
}: {
  d: string;
  paint: string;
  opacity: number;
  sliceIndex: number;
  fadeMemory: FadeMemory;
}): React.ReactElement => {
  const ref = useEasedFade<SVGPathElement>({
    memory: fadeMemory,
    markKey: sliceIndex,
    opacity,
    cssProperty: 'opacity',
  });
  return (
    <path ref={ref} d={d} fill={paint} stroke={paint} {...DONUT_SLICE_STROKE} opacity={opacity} />
  );
};

const ChartDonutBody: React.FC<ChartDonutProps & { fittedOuterRadius: number }> = ({
  fittedOuterRadius,
  cx = '50%',
  cy = '50%',
  radius = 'medium',
  dataKey,
  nameKey,
  children,
  data,
  colorTheme = 'categorical',
  type = 'circle',
  ...rest
}) => {
  const baseRadiusConfig = RADIUS_MAPPING[radius];
  const themeColors = useChartsColorTheme({
    colorTheme,
    chartName: 'donut',
  });
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const { theme } = useTheme();
  const { selectedDataKeys } = useCommonChartComponentsContext();

  // Filter data based on selectedDataKeys and build index mapping in a single pass
  // - filteredData: allows the donut chart to re-render with correct proportions
  // - filteredToOriginalIndexMap: ensures colors remain consistent even when data is filtered
  const { filteredData, filteredToOriginalIndexMap } = useMemo(() => {
    if (!selectedDataKeys) return { filteredData: data, filteredToOriginalIndexMap: null };

    const filteredData: typeof data = [];
    const filteredToOriginalIndexMap: Record<number, number> = {};

    data.forEach((item, originalIdx) => {
      const itemName = getItemName(item, nameKey);
      if (selectedDataKeys.includes(sanitizeString(itemName as string))) {
        filteredToOriginalIndexMap[filteredData.length] = originalIdx;
        filteredData.push(item);
      }
    });

    return { filteredData, filteredToOriginalIndexMap };
  }, [data, nameKey, selectedDataKeys]);

  // The radius that fits the plot area. The inner radius keeps the ratio of the `radius` size.
  const scaledOuterRadius = fittedOuterRadius;
  const scaledInnerRadius = Math.round(
    (fittedOuterRadius * baseRadiusConfig.innerRadius) / baseRadiusConfig.outerRadius,
  );
  // Each slice's gradient needs ids that no other chart on the page uses.
  const gradientNamespace = useGradientNamespace('donut');
  const fadeMemory = useFadeMemory();

  const getCellOpacity = (hoveredIndex: number | null, currentIndex: number): number => {
    if (hoveredIndex === null) return 1;
    if (hoveredIndex === currentIndex) return 1;
    return CHART_FADE_OPACITY;
  };

  const modifiedChildren = useMemo(() => {
    if (Array.isArray(children)) {
      // Filter children based on selectedDataKeys to match filtered data
      const filteredChildren = selectedDataKeys
        ? children.filter((child, index) => {
            if (getComponentId(child) !== componentId.cell) return true;
            const itemName = getItemName(data[index], nameKey) as string;
            return selectedDataKeys.includes(sanitizeString(itemName));
          })
        : children;

      return filteredChildren.map((child, filteredIndex) => {
        if (getComponentId(child) === componentId.cell) {
          /* 
           Why we are not using React.cloneElement ?  just use ChartDonutCell no?
           cell can never be  custom component in recharts. (as of v3.1.2)
           (https://github.com/recharts/recharts/issues/2788)
           https://github.com/recharts/recharts/discussions/5474

           So we have placeholder component ChartDonutCell. which we replaced by RechartsCell internally so dev can see hover effects
           working out of box. 
           */
          // Use original index for color lookup to maintain consistent colors
          const originalIndex = filteredToOriginalIndexMap
            ? filteredToOriginalIndexMap[filteredIndex]
            : filteredIndex;
          const colorToken = child.props.color || themeColors[originalIndex];
          return (
            <RechartsCell
              {...child.props}
              {...sliceColorProps(colorToken)}
              fill={getIn(theme.colors, colorToken)}
              key={filteredIndex}
              opacity={getCellOpacity(hoveredIndex, filteredIndex)}
              strokeWidth={0}
            />
          );
        } else {
          return child;
        }
      });
    }
    return filteredData?.map((_, index) => {
      // Use original index for color lookup to maintain consistent colors
      const originalIndex = filteredToOriginalIndexMap ? filteredToOriginalIndexMap[index] : index;
      return (
        <RechartsCell
          {...sliceColorProps(themeColors[originalIndex])}
          fill={getIn(theme.colors, themeColors[originalIndex])}
          key={index}
          opacity={getCellOpacity(hoveredIndex, index)}
          strokeWidth={0}
        />
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    children,
    data,
    filteredData,
    colorTheme,
    hoveredIndex,
    themeColors,
    selectedDataKeys,
    filteredToOriginalIndexMap,
    nameKey,
  ]);

  return (
    <RechartsPie
      // One entrance for every chart: motion.duration.gentle, as the native sweep. recharts'
      // default is 1.5s.
      animationDuration={theme.motion.duration.gentle}
      {...rest}
      dataKey={dataKey}
      nameKey={nameKey}
      cx={cx}
      cy={cy}
      outerRadius={scaledOuterRadius}
      innerRadius={scaledInnerRadius}
      data={filteredData}
      startAngle={START_AND_END_ANGLES[type].startAngle}
      endAngle={START_AND_END_ANGLES[type].endAngle}
      onMouseEnter={(_, index) => {
        setHoveredIndex(index);
      }}
      onMouseLeave={() => {
        setHoveredIndex(null);
      }}
      // The gap and the rounded corners are drawn by the slice shape, which also paints the
      // slice's radial gradient: from the colour's .subtle step at the hole to the colour itself
      // at the edge. The stroke, in the same paint, rounds the corners.
      shape={(props: unknown, index: number) => {
        const sector = props as DonutSectorShapeProps;
        const { colorToken } = sector;
        if (!colorToken) return <g />;
        const gradientId = `${gradientNamespace}-${index}`;
        const paint = `url(#${gradientId})`;
        return (
          <g>
            <defs>
              <radialGradient
                id={gradientId}
                gradientUnits="userSpaceOnUse"
                cx={sector.cx}
                cy={sector.cy}
                r={sector.outerRadius}
              >
                {getDonutGradientStops({
                  innerRadius: sector.innerRadius,
                  outerRadius: sector.outerRadius,
                  colorToken,
                }).map((stop) => (
                  <stop
                    key={stop.offset}
                    offset={stop.offset}
                    stopColor={getIn(theme.colors, stop.colorToken)}
                  />
                ))}
              </radialGradient>
            </defs>
            <DonutSlice
              d={getDonutSlicePath({
                cx: sector.cx,
                cy: sector.cy,
                innerRadius: sector.innerRadius,
                outerRadius: sector.outerRadius,
                startAngle: sector.startAngle,
                endAngle: sector.endAngle,
              })}
              paint={paint}
              opacity={sector.opacity ?? 1}
              sliceIndex={index}
              fadeMemory={fadeMemory}
            />
          </g>
        );
      }}
    >
      {modifiedChildren}
    </RechartsPie>
  );
};

// usePlotArea gives a new object on each store change. The memo renders the body again only when
// the radius or a prop changes. Else each render updates the store again, with no end.
const ChartDonutBodyMemo = React.memo(ChartDonutBody);

/**
 * The ring fits the plot area, the box less the legend. The outer radius is half the shorter side
 * of the plot, less `DONUT_EDGE`, and at most the `radius` size. The ring sits in the centre of the
 * plot, so no part is cut at any box size. Until recharts measures the plot, no ring is drawn.
 */
const _ChartDonut: React.FC<ChartDonutProps> = (props) => {
  const plotArea = usePlotArea();
  if (!plotArea) return null;
  return (
    <ChartDonutBodyMemo
      {...props}
      fittedOuterRadius={getDonutOuterRadius(plotArea, props.radius)}
    />
  );
};

const ChartDonut = assignWithoutSideEffects(_ChartDonut, {
  componentId: componentId.chartDonut,
});

export { ChartDonut, ChartDonutWrapper, ChartDonutCell };
