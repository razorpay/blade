import React from 'react';
import { LEGEND_SWATCH_RADIUS, LEGEND_SWATCH_SIZE } from '../CommonChartComponents/tokens';
import { useGradientNamespace } from './useGradientNamespace';

/**
 * A legend swatch: a 10px rounded square that fades top to bottom from `startColor` to `endColor`,
 * the way its marks do.
 */
const ChartLegendSwatch = ({
  startColor,
  endColor,
  startOpacity,
  endOpacity,
}: {
  startColor: string;
  endColor: string;
  startOpacity: number;
  endOpacity: number;
}): React.ReactElement => {
  const gradientId = `${useGradientNamespace('legend-swatch')}-fade`;
  return (
    <svg
      width={LEGEND_SWATCH_SIZE}
      height={LEGEND_SWATCH_SIZE}
      aria-hidden="true"
      data-blade-legend-swatch="fade"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={startColor} stopOpacity={startOpacity} />
          <stop offset="1" stopColor={endColor} stopOpacity={endOpacity} />
        </linearGradient>
      </defs>
      <rect
        width={LEGEND_SWATCH_SIZE}
        height={LEGEND_SWATCH_SIZE}
        rx={LEGEND_SWATCH_RADIUS}
        fill={`url(#${gradientId})`}
      />
    </svg>
  );
};

export { ChartLegendSwatch };
