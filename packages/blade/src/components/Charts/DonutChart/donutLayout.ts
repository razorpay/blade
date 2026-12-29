import { DONUT_EDGE, RADIUS_MAPPING } from './tokens';

type DonutRadiusSize = keyof typeof RADIUS_MAPPING;
type PlotArea = { x: number; y: number; width: number; height: number };

/**
 * The outer radius of a ring that fits the plot area. Half the shorter side of the plot,
 * less `DONUT_EDGE` for the anti-aliased edge, and at most the `radius` size.
 */
const getDonutOuterRadius = (plotArea: PlotArea, radius: DonutRadiusSize = 'medium'): number =>
  Math.max(
    0,
    Math.min(
      RADIUS_MAPPING[radius].outerRadius,
      Math.floor(Math.min(plotArea.width, plotArea.height) / 2 - DONUT_EDGE),
    ),
  );

/**
 * The legend position that makes the ring and the legend one group. The ring stays in the
 * centre of the plot, and the legend box starts at the edge of the ring. The legend's own padding
 * is the gap. recharts keeps the plot the size of the box less the legend, so the group is
 * centred in the box.
 */
const getDonutLegendPosition = ({
  plotArea,
  radius,
  chartWidth,
  chartHeight,
  placement,
}: {
  plotArea: PlotArea;
  radius?: DonutRadiusSize;
  chartWidth: number;
  chartHeight: number;
  placement: 'top' | 'bottom' | 'left' | 'right';
}): { top?: number; bottom?: number; left?: number; right?: number } => {
  const outerRadius = getDonutOuterRadius(plotArea, radius);
  const cx = plotArea.x + plotArea.width / 2;
  const cy = plotArea.y + plotArea.height / 2;
  if (placement === 'top') return { bottom: chartHeight - (cy - outerRadius) };
  if (placement === 'left') return { right: chartWidth - (cx - outerRadius) };
  if (placement === 'right') return { left: cx + outerRadius };
  return { top: cy + outerRadius };
};

export { getDonutOuterRadius, getDonutLegendPosition };
export type { DonutRadiusSize };
