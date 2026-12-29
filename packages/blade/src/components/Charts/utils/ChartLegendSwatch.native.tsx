import React from 'react';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { LEGEND_SWATCH_RADIUS, LEGEND_SWATCH_SIZE } from '../CommonChartComponents/tokens';
import { useGradientNamespace } from './useGradientNamespace';

/**
 * A legend swatch: a 10px rounded square that fades top to bottom from `startColor` to `endColor`,
 * the way its marks do, as on web.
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
    <Svg width={LEGEND_SWATCH_SIZE} height={LEGEND_SWATCH_SIZE}>
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={startColor} stopOpacity={startOpacity} />
          <Stop offset="1" stopColor={endColor} stopOpacity={endOpacity} />
        </LinearGradient>
      </Defs>
      <Rect
        width={LEGEND_SWATCH_SIZE}
        height={LEGEND_SWATCH_SIZE}
        rx={LEGEND_SWATCH_RADIUS}
        fill={`url(#${gradientId})`}
      />
    </Svg>
  );
};

export { ChartLegendSwatch };
