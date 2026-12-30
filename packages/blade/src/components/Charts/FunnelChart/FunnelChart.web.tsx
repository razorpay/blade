import React from 'react';
import {
  FunnelChart as RechartsFunnelChart,
  Funnel as RechartsFunnel,
  ResponsiveContainer as RechartsResponsiveContainer,
  usePlotArea,
} from 'recharts';
import { CommonChartComponentsContext } from '../CommonChartComponents';
import { useRenderOnFontLoad } from '../CommonChartComponents/CommonChartComponents.web';
import { CHART_FADE_OPACITY } from '../CommonChartComponents/tokens';
import { measureTextWidth, truncateToWidth } from '../CommonChartComponents/utils';
import type { ChartsCategoricalColorToken } from '../CommonChartComponents/types';
import { useChartsColorTheme } from '../utils';
import { useEasedFade, useFadeMemory } from '../utils/useEasedFade';
import type { FadeMemory } from '../utils/useEasedFade';
import { getFunnelRows } from './getFunnelRows';
import type { FunnelRow } from './getFunnelRows';
import { getFunnelLayout, getFunnelStageOpacity } from './funnelLayout';
import type { FunnelOrientation } from './funnelLayout';
import {
  componentIds,
  FUNNEL_CHIP_HEIGHT,
  FUNNEL_CHIP_PADDING_X,
  FUNNEL_LABEL_GAP,
  FUNNEL_NAME_MAX_SHARE,
  NAME_KEY,
  VALUE_KEY,
} from './tokens';
import type { ChartFunnelProps, ChartFunnelWrapperProps } from './types';
import { useTheme } from '~components/BladeProvider';
import type { Theme } from '~components/BladeProvider';
import BaseBox from '~components/Box/BaseBox';
import getIn from '~utils/lodashButBetter/get';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { getComponentId } from '~utils/isValidAllowedChildren';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute } from '~utils/metaAttribute';
import { throwBladeError } from '~utils/logger';

/** What the wrapper hands its ChartFunnel: the rows to draw, which way and in which colour. */
const FunnelContext = React.createContext<{
  rows: FunnelRow[];
  orientation: FunnelOrientation;
  colorToken: ChartsCategoricalColorToken;
} | null>(null);

type FunnelFont = { size: number; weight: number | string; family: string };

/**
 * A count in its short form: 48K, 9.8K, 1.2L. The axis ticks' short form keeps a decimal (48.2K),
 * which is hardly narrower than the count itself, so this one rounds to two digits or more.
 */
const shortCountFormatter = new Intl.NumberFormat('en-IN', { notation: 'compact' });

const getChipWidth = (text: string, font: FunnelFont): number =>
  measureTextWidth(text, font) + FUNNEL_CHIP_PADDING_X * 2;

/** A stage's row, as recharts hands it to the stage shape. */
type FunnelStageProps = FunnelRow & { stageIndex: number };

/** A label chip: the count of a stage, or its share inside the band. */
const FunnelChip = ({
  x,
  y,
  text,
  align,
  maxWidth,
  font,
  theme,
}: {
  x: number;
  y: number;
  text: string;
  /** `end` puts the chip's right edge at `x`; `middle` centres it on `x`. */
  align: 'middle' | 'end';
  /** In a tight stage the chip gives up its side padding, so it stays within this width. */
  maxWidth: number;
  font: FunnelFont;
  theme: Theme;
}): React.ReactElement => {
  const width = Math.min(getChipWidth(text, font), maxWidth);
  const left = align === 'end' ? x - width : x - width / 2;
  return (
    <g aria-hidden="true">
      <rect
        x={left}
        y={y - FUNNEL_CHIP_HEIGHT / 2}
        width={width}
        height={FUNNEL_CHIP_HEIGHT}
        rx={theme.border.radius.small}
        fill={theme.colors.surface.background.gray.intense}
        stroke={theme.colors.surface.border.gray.muted}
        strokeWidth={theme.border.width.thin}
      />
      <text
        x={left + width / 2}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={font.size}
        fontWeight={font.weight}
        fontFamily={font.family}
        fill={theme.colors.surface.text.gray.normal}
      >
        {text}
      </text>
    </g>
  );
};

// One step, its band and labels. Its hover fade eases (see `useEasedFade`), as Recharts redraws the
// steps on hover.
const FunnelStage = ({
  role,
  ariaLabel,
  opacity,
  stageIndex,
  fadeMemory,
  children,
}: {
  role?: string;
  ariaLabel?: string;
  opacity: number;
  stageIndex: number;
  fadeMemory: FadeMemory;
  children: React.ReactNode;
}): React.ReactElement => {
  const ref = useEasedFade<SVGGElement>({
    memory: fadeMemory,
    markKey: stageIndex,
    opacity,
    cssProperty: 'opacity',
  });
  return (
    <g ref={ref} role={role} aria-label={ariaLabel} opacity={opacity}>
      {children}
    </g>
  );
};

const _ChartFunnel = (_props: ChartFunnelProps): JSX.Element | null => {
  const { theme, colorScheme } = useTheme();
  const plotArea = usePlotArea();
  const context = React.useContext(FunnelContext);
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const fadeMemory = useFadeMemory();
  const rows = context?.rows ?? [];
  const orientation = context?.orientation ?? 'vertical';
  const isVertical = orientation === 'vertical';
  // Names in 12px regular, counts and shares in 12px semibold.
  const { nameFont, chipFont } = React.useMemo(() => {
    const font = {
      size: theme.typography.fonts.size[75],
      weight: theme.typography.fonts.weight.regular,
      family: theme.typography.fonts.family.text,
    };
    return {
      nameFont: font,
      chipFont: { ...font, weight: theme.typography.fonts.weight.semibold },
    };
  }, [theme]);

  // usePlotArea gives a new object on each store change, and this funnel's data goes back into the
  // store: keyed on the object, the two would update each other with no end. So the plot is kept
  // by its numbers.
  const plotX = plotArea?.x;
  const plotY = plotArea?.y;
  const plotWidth = plotArea?.width;
  const plotHeight = plotArea?.height;
  const plot = React.useMemo(
    () =>
      plotX === undefined ||
      plotY === undefined ||
      plotWidth === undefined ||
      plotHeight === undefined
        ? undefined
        : { x: plotX, y: plotY, width: plotWidth, height: plotHeight },
    [plotX, plotY, plotWidth, plotHeight],
  );

  const fontLoads = useRenderOnFontLoad(true);
  const layout = React.useMemo(() => {
    if (!plot) return [];
    // A vertical funnel keeps room on its left for the widest count chip and on its right for the
    // longest name, up to a share of the width. A horizontal one keeps a row for the names below.
    const countGutter = isVertical
      ? Math.max(0, ...rows.map((row) => getChipWidth(String(row[VALUE_KEY]), chipFont))) +
        FUNNEL_LABEL_GAP
      : 0;
    const nameGutter = isVertical
      ? Math.min(
          Math.max(0, ...rows.map((row) => measureTextWidth(row[NAME_KEY], nameFont))) +
            FUNNEL_LABEL_GAP,
          plot.width * FUNNEL_NAME_MAX_SHARE,
        )
      : nameFont.size + FUNNEL_LABEL_GAP;
    return getFunnelLayout({
      counts: rows.map((row) => row[VALUE_KEY]),
      plot,
      orientation,
      countGutter,
      nameGutter,
    });
    // fontLoads: measure again once the web font is in. The labels follow, as they need the layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plot, rows, orientation, isVertical, chipFont, nameFont, fontLoads]);

  // Each stage's labels, made to fit, and whether its share fits inside the band: measured once per
  // layout, not on every hover.
  const labels = React.useMemo(() => {
    // Once one count does not fit its stage, all of them go short, so the row reads as one.
    const hasShortCounts = layout.some(
      (stage, index) =>
        getChipWidth(String(rows[index][VALUE_KEY]), chipFont) > stage.labelMaxWidth,
    );
    return layout.map((stage, index) => {
      const row = rows[index];
      // A label wider than its stage is left out: the tooltip has the count.
      const fitOrHide = (text: string): string | undefined =>
        measureTextWidth(text, chipFont) <= stage.labelMaxWidth ? text : undefined;
      const share = row.share ? fitOrHide(row.share) : undefined;
      const isShareInside = isVertical
        ? stage.thickness >= (share ? getChipWidth(share, chipFont) : 0) + FUNNEL_LABEL_GAP
        : stage.thickness >= FUNNEL_CHIP_HEIGHT + FUNNEL_LABEL_GAP / 2;
      // Beside a vertical band the share runs towards the step's name, so in a narrow chart it is left
      // out rather than drawn over it. Screen readers still read it.
      const isShareOnName =
        isVertical &&
        !isShareInside &&
        stage.shareOutsideAnchor.x +
          measureTextWidth(share ?? '', chipFont) +
          FUNNEL_LABEL_GAP / 2 >
          stage.nameAnchor.x;
      return {
        name: truncateToWidth(row[NAME_KEY], stage.nameMaxWidth, nameFont),
        count: fitOrHide(
          hasShortCounts ? shortCountFormatter.format(row[VALUE_KEY]) : String(row[VALUE_KEY]),
        ),
        share: isShareOnName ? undefined : share,
        isShareInside,
      };
    });
  }, [layout, rows, isVertical, chipFont, nameFont]);

  // recharts places a step's tooltip at its `tooltipPosition`. A row's own fields win over the ones
  // recharts works out for its vertical trapezoid, so each row carries the middle of the stage as
  // this funnel draws it, in either orientation.
  const data = React.useMemo(
    () =>
      rows.map((row, stageIndex) => ({
        ...row,
        stageIndex,
        tooltipPosition: layout[stageIndex]?.centre,
      })),
    [rows, layout],
  );

  if (!context || layout.length === 0) return null;
  const fill = getIn(theme.colors, context.colorToken);

  return (
    <RechartsFunnel
      data={data}
      dataKey={VALUE_KEY}
      nameKey={NAME_KEY}
      isAnimationActive={false}
      onMouseEnter={(_data: unknown, index: number) => setHoveredIndex(index)}
      onMouseLeave={() => setHoveredIndex(null)}
      shape={(props: unknown) => {
        const stage = props as FunnelStageProps;
        const index = stage.stageIndex;
        const stageLayout = layout[index];
        if (!stageLayout) return <g />;
        const isDimmed = hoveredIndex !== null && hoveredIndex !== index;
        const stageOpacity = getFunnelStageOpacity({
          index,
          count: layout.length,
          colorScheme: colorScheme === 'dark' ? 'dark' : 'light',
        });
        const { name, count, share, isShareInside } = labels[index];
        return (
          <FunnelStage
            role={stage.role}
            ariaLabel={stage['aria-label']}
            opacity={isDimmed ? CHART_FADE_OPACITY : 1}
            stageIndex={index}
            fadeMemory={fadeMemory}
          >
            <path d={stageLayout.path} fill={fill} fillOpacity={stageOpacity} />
            {count ? (
              <FunnelChip
                x={stageLayout.countAnchor.x}
                y={stageLayout.countAnchor.y}
                text={count}
                align={isVertical ? 'end' : 'middle'}
                maxWidth={stageLayout.labelMaxWidth}
                font={chipFont}
                theme={theme}
              />
            ) : null}
            {/* The share sits inside the band when it fits, else just past the band's edge, if
                that leaves the step's name clear. */}
            {share ? (
              isShareInside ? (
                <FunnelChip
                  x={stageLayout.centre.x}
                  y={stageLayout.centre.y}
                  text={share}
                  align="middle"
                  maxWidth={stageLayout.labelMaxWidth}
                  font={chipFont}
                  theme={theme}
                />
              ) : (
                <text
                  aria-hidden="true"
                  x={stageLayout.shareOutsideAnchor.x}
                  y={stageLayout.shareOutsideAnchor.y}
                  textAnchor={isVertical ? 'start' : 'middle'}
                  dominantBaseline="central"
                  fontSize={chipFont.size}
                  fontWeight={chipFont.weight}
                  fontFamily={chipFont.family}
                  fill={theme.colors.surface.text.gray.normal}
                >
                  {share}
                </text>
              )
            ) : null}
            <text
              aria-hidden="true"
              x={stageLayout.nameAnchor.x}
              y={stageLayout.nameAnchor.y}
              textAnchor={isVertical ? 'start' : 'middle'}
              dominantBaseline="central"
              fontSize={nameFont.size}
              fontFamily={nameFont.family}
              fill={theme.colors.surface.text.gray.muted}
            >
              {name}
            </text>
          </FunnelStage>
        );
      }}
    />
  );
};

/**
 * ChartFunnel draws the steps of a `ChartFunnelWrapper` with Recharts' `Funnel`.
 *
 * ----
 *
 * #### Usage
 *
 * ```tsx
 * <ChartFunnelWrapper data={[{ step: 'Visited', count: 1200 }, { step: 'Paid', count: 300 }]}>
 *   <ChartTooltip />
 *   <ChartFunnel dataKey="count" nameKey="step" />
 * </ChartFunnelWrapper>
 * ```
 *
 * ----
 * Checkout {@link https://blade.razorpay.com/?path=/docs/components-charts-funnelchart FunnelChart Documentation}
 */
const ChartFunnel = assignWithoutSideEffects(_ChartFunnel, {
  componentId: componentIds.chartFunnel,
});

/**
 * ChartFunnelWrapper shows how many reach each step of a sequence, as a Recharts `FunnelChart`.
 * Compose it with one `ChartFunnel` and an optional `ChartTooltip`.
 *
 * ----
 *
 * #### Usage
 *
 * ```tsx
 * <Box height="300px">
 *   <ChartFunnelWrapper data={steps}>
 *     <ChartTooltip />
 *     <ChartFunnel dataKey="count" nameKey="step" />
 *   </ChartFunnelWrapper>
 * </Box>
 * ```
 *
 * ----
 * Checkout {@link https://blade.razorpay.com/?path=/docs/components-charts-funnelchart FunnelChart Documentation}
 */
const ChartFunnelWrapper = ({
  data,
  children,
  orientation = 'vertical',
  testID,
  ...restProps
}: ChartFunnelWrapperProps): JSX.Element => {
  const funnels = React.Children.toArray(children).filter(
    (child): child is React.ReactElement<ChartFunnelProps> =>
      React.isValidElement(child) && getComponentId(child) === componentIds.chartFunnel,
  );
  const [funnel] = funnels;
  if (funnels.length !== 1) {
    throwBladeError({
      message: 'ChartFunnelWrapper needs exactly one ChartFunnel child',
      moduleName: 'ChartFunnelWrapper',
    });
  }
  const dataKey = funnel?.props.dataKey ?? '';
  const nameKey = funnel?.props.nameKey ?? 'name';
  const [defaultColor] = useChartsColorTheme({});
  const color = funnel?.props.color ?? defaultColor;
  if (
    data.length > 0 &&
    !(data.some((row) => dataKey in row) && data.some((row) => nameKey in row))
  ) {
    throwBladeError({
      message: `ChartFunnel's dataKey "${dataKey}" and nameKey "${nameKey}" must both be keys of the data rows`,
      moduleName: 'ChartFunnelWrapper',
    });
  }
  const rows = React.useMemo(() => getFunnelRows(data, dataKey, nameKey), [data, dataKey, nameKey]);

  return (
    <CommonChartComponentsContext.Provider
      value={{
        chartName: 'funnel',
        dataLength: rows.length,
        dataColorMapping: { [VALUE_KEY]: { colorToken: color, isCustomColor: true } },
      }}
    >
      <BaseBox
        {...metaAttribute({ name: 'funnel-chart', testID })}
        {...makeAnalyticsAttribute(restProps)}
        width="100%"
        height="100%"
        {...restProps}
      >
        <FunnelContext.Provider value={{ rows, orientation, colorToken: color }}>
          <RechartsResponsiveContainer width="100%" height="100%">
            <RechartsFunnelChart data={rows} accessibilityLayer={false}>
              {children}
            </RechartsFunnelChart>
          </RechartsResponsiveContainer>
        </FunnelContext.Provider>
      </BaseBox>
    </CommonChartComponentsContext.Provider>
  );
};

export { ChartFunnelWrapper, ChartFunnel };
