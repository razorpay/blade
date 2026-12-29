import React from 'react';
import { LinearGradient, Stop } from 'react-native-svg';
import { CHART_GRADIENT_END_OPACITY } from '../CommonChartComponents/tokens';

/**
 * A top-to-bottom fade in one colour: `topOpacity` at the top, `bottomOpacity` (nothing, unless
 * set) at the bottom. Line washes, area fills and reference bands paint with it, as on web.
 */
const ChartFadeGradient = ({
  id,
  color,
  topOpacity,
  bottomOpacity = CHART_GRADIENT_END_OPACITY,
}: {
  id: string;
  color: string;
  topOpacity: number;
  bottomOpacity?: number;
}): React.ReactElement => (
  <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <Stop offset="0" stopColor={color} stopOpacity={topOpacity} />
    <Stop offset="1" stopColor={color} stopOpacity={bottomOpacity} />
  </LinearGradient>
);

export { ChartFadeGradient };
