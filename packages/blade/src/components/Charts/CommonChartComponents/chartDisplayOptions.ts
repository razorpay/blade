import React from 'react';
import type {
  ChartCartesianGridProps,
  ChartDonutLegendPlacement,
  ChartGridlineWidth,
  ChartLegendGap,
  ChartLegendProps,
  ChartResolvedYLabelPosition,
  ChartYAxisProps,
  ChartYLabelPosition,
} from './types';
import { componentId } from './tokens';
import { logger } from '~utils/logger';
import { getComponentId } from '~utils/isValidAllowedChildren';

type ChartDisplayOptions = {
  showBorder: boolean;
  /** True when ChartCartesianGrid sets `showBorder`. Only a set border puts `overlap` labels left. */
  isBorderSet: boolean;
  /** True for a bar chart with `layout="vertical"`: its Y axis holds category names. */
  isVerticalBar: boolean;
  /** True when a ChartYAxis child shows its labels: it has no `hide`. */
  hasYLabels: boolean;
  yLabelPosition: ChartResolvedYLabelPosition;
  yGridlines: boolean;
  gridlineWidth: ChartGridlineWidth;
  legendPlacement?: ChartDonutLegendPlacement;
  /** The legend gap token. */
  legendGap: ChartLegendGap;
};

/**
 * The display options as the children of a chart wrapper set them: `ChartCartesianGrid`
 * (`horizontal`, `lineWidth`, `showBorder`), the first `ChartYAxis` (`labelPosition`) and
 * `ChartLegend` (`placement`, `gap`).
 */
type ChartChildDisplayProps = {
  showBorder?: boolean;
  /** True when a ChartXAxis or a ChartYAxis child shows: it has no `hide`. */
  hasAxis?: boolean;
  /** True when a ChartYAxis child shows: it has no `hide`. */
  hasYLabels?: boolean;
  /** False when ChartCartesianGrid has `horizontal={false}`. */
  yGridlines?: boolean;
  gridlineWidth?: ChartGridlineWidth;
  yLabelPosition?: ChartYLabelPosition;
  legendPlacement?: ChartDonutLegendPlacement;
  legendGap?: ChartLegendGap;
};

/**
 * The direct children of a chart wrapper, arrays flattened, with the children of each
 * `React.Fragment` in its place, at any depth. An app can wrap the grid, the axes and the legend
 * in a fragment.
 */
const getDisplayChildren = (children: React.ReactNode): React.ReactNode[] =>
  React.Children.toArray(children).flatMap((child) =>
    React.isValidElement(child) && child.type === React.Fragment
      ? getDisplayChildren((child.props as { children?: React.ReactNode }).children)
      : [child],
  );

/** The props of the first child, as `getDisplayChildren` reads them, with this component id. */
const findChildProps = <Props>(children: React.ReactNode, id: string): Props | undefined => {
  const child = getDisplayChildren(children).find(
    (node) => React.isValidElement(node) && getComponentId(node) === id,
  );
  return React.isValidElement(child) ? (child.props as Props) : undefined;
};

/** The number of children, as `getDisplayChildren` reads them, with this component id. */
const countChildrenOf = (children: React.ReactNode, id: string): number =>
  getDisplayChildren(children).filter(
    (child) => React.isValidElement(child) && getComponentId(child) === id,
  ).length;

/** True when a child, as `getDisplayChildren` reads them, is a shown ChartXAxis or ChartYAxis. */
const hasShownAxis = (children: React.ReactNode): boolean =>
  getDisplayChildren(children).some(
    (child) =>
      React.isValidElement(child) &&
      (getComponentId(child) === componentId.chartXAxis ||
        getComponentId(child) === componentId.chartYAxis) &&
      !(child.props as { hide?: boolean }).hide,
  );

/**
 * Reads the display options from the children of a chart wrapper. The wrapper puts them in the
 * context, so the layout of the plot, the legend and the label column reads them in one place.
 */
const readChildDisplayProps = (children: React.ReactNode): ChartChildDisplayProps => {
  const grid = findChildProps<ChartCartesianGridProps>(children, componentId.chartCartesianGrid);
  const yAxis = findChildProps<ChartYAxisProps>(children, componentId.chartYAxis);
  const legend = findChildProps<ChartLegendProps>(children, componentId.chartLegend);
  return {
    showBorder: grid?.showBorder,
    hasAxis: hasShownAxis(children),
    hasYLabels: yAxis !== undefined && !yAxis.hide,
    yGridlines: grid?.horizontal === false ? false : undefined,
    gridlineWidth: grid?.lineWidth,
    yLabelPosition: yAxis?.labelPosition,
    legendPlacement: legend?.placement,
    legendGap: legend?.gap,
  };
};

/**
 * Where the Y labels sit. `overlap` with a set border (`showBorder` on ChartCartesianGrid) is
 * `left`: the border would run under the labels. With the default border, `overlap` stays, and
 * the chart has no border. A bar chart with its categories on the Y axis always takes `left`, so
 * its category names sit in a column next to their bars.
 */
const resolveYLabelPosition = (
  yLabelPosition: ChartYLabelPosition | undefined,
  {
    isBorderSet = false,
    isVerticalBar = false,
    isBar = false,
  }: { isBorderSet?: boolean; isVerticalBar?: boolean; isBar?: boolean },
): ChartResolvedYLabelPosition => {
  if (isVerticalBar) return 'left';
  // Bars start at the left edge of the plot, so they would hide `overlap` labels.
  if (yLabelPosition === 'overlap' && (isBorderSet || isBar)) return 'left';
  return yLabelPosition ?? 'left';
};

/**
 * Resolves the display options of a chart, as its children set them. By default: a border when a
 * ChartXAxis or a ChartYAxis shows, `left` Y labels and `thinner` gridlines. An explicit prop
 * wins. `overlap` with a set border resolves to `left`. `overlap` with no set border stays, and
 * the chart has no border.
 *
 * `isVerticalBar`: a bar chart with its categories on the Y axis always takes `left`.
 * `isBar`: a bar chart shows `overlap` as `left`. The bars would hide labels inside the plot.
 * `isDonut`: only a donut takes a `left` or `right` legend. Other charts show it at the bottom.
 */
const resolveChartDisplayOptions = (
  {
    showBorder,
    hasAxis = false,
    hasYLabels = false,
    yLabelPosition,
    yGridlines,
    gridlineWidth,
    legendPlacement,
    legendGap,
  }: ChartChildDisplayProps,
  {
    isVerticalBar = false,
    isBar = false,
    isDonut = false,
  }: { isVerticalBar?: boolean; isBar?: boolean; isDonut?: boolean } = {},
): ChartDisplayOptions => {
  const isSidePlacement = legendPlacement === 'left' || legendPlacement === 'right';
  const isBorderSet = showBorder === true;
  const resolvedYLabelPosition = resolveYLabelPosition(yLabelPosition, {
    isBorderSet,
    isVerticalBar,
    isBar,
  });

  return {
    showBorder: showBorder ?? (hasAxis && resolvedYLabelPosition !== 'overlap'),
    isBorderSet,
    isVerticalBar,
    hasYLabels,
    yLabelPosition: resolvedYLabelPosition,
    yGridlines: yGridlines ?? true,
    gridlineWidth: gridlineWidth ?? 'thinner',
    legendPlacement: isSidePlacement && !isDonut ? undefined : legendPlacement,
    legendGap: legendGap ?? 'spacing.5',
  };
};

/** The display props of each child, by component, for the development warning on native. */
const DISPLAY_CHILD_PROPS: ReadonlyArray<{
  id: string;
  name: string;
  props: ReadonlyArray<string>;
}> = [
  {
    id: componentId.chartCartesianGrid,
    name: 'ChartCartesianGrid',
    props: ['lineWidth', 'showBorder'],
  },
  { id: componentId.chartYAxis, name: 'ChartYAxis', props: ['labelPosition'] },
  { id: componentId.chartLegend, name: 'ChartLegend', props: ['placement', 'gap'] },
];

/** The display props set on the children, as `ChartLegend placement`. */
const getSetChildDisplayProps = (children: React.ReactNode): string[] => {
  const childArray = getDisplayChildren(children);
  return DISPLAY_CHILD_PROPS.flatMap(({ id, name, props }) => {
    const setProps = new Set<string>();
    childArray.forEach((child) => {
      if (!React.isValidElement(child) || getComponentId(child) !== id) return;
      const childProps = child.props as Record<string, unknown>;
      props.forEach((prop) => {
        if (childProps[prop] !== undefined) setProps.add(prop);
      });
    });
    return Array.from(setProps, (prop) => `${name} ${prop}`);
  });
};

/**
 * Development only, native: warns when a prop that works on web only is set. The native charts
 * ignore `valueFormat` and the display props of the children.
 */
const useWarnWebOnlyChartProps = (
  { hasValueFormat, children }: { hasValueFormat: boolean; children: React.ReactNode },
  moduleName: string,
): void => {
  const setNames = [
    ...(hasValueFormat ? ['valueFormat'] : []),
    ...getSetChildDisplayProps(children),
  ].join(', ');
  React.useEffect(() => {
    if (!setNames) return;
    logger({
      type: 'warn',
      moduleName,
      message: `${setNames} works on web only. The native chart ignores it.`,
    });
  }, [setNames, moduleName]);
};

/**
 * Development only: warns when a Blade display prop and the recharts prop it sets are both set on
 * one component. The Blade prop wins.
 */
const useWarnOverriddenRechartsProps = (
  pairs: ReadonlyArray<{ bladeProp: string; rechartsProp: string; isBothSet: boolean }>,
  moduleName: string,
): void => {
  const message = pairs
    .filter(({ isBothSet }) => isBothSet)
    .map(
      ({ bladeProp, rechartsProp }) =>
        `${bladeProp} and ${rechartsProp} are both set. ${bladeProp} wins, and ${rechartsProp} is ignored.`,
    )
    .join(' ');
  React.useEffect(() => {
    if (!message) return;
    logger({ type: 'warn', moduleName, message });
  }, [message, moduleName]);
};

export {
  resolveChartDisplayOptions,
  resolveYLabelPosition,
  readChildDisplayProps,
  useWarnWebOnlyChartProps,
  useWarnOverriddenRechartsProps,
  countChildrenOf,
  getDisplayChildren,
  findChildProps,
};
export type { ChartDisplayOptions, ChartChildDisplayProps };
