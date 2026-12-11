import React from 'react';
import { LinearGradient, Stop } from 'react-native-svg';
import { CHART_GRADIENT_END_OPACITY } from '../CommonChartComponents/tokens';

/**
 * A top-to-bottom fade in one colour: `topOpacity` at the top, nothing at the bottom. Line washes
 * and area fills paint with it, as on web.
 */
const ChartFadeGradient = ({
  id,
  color,
  topOpacity,
}: {
  id: string;
  color: string;
  topOpacity: number;
}): React.ReactElement => (
  <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <Stop offset="0" stopColor={color} stopOpacity={topOpacity} />
    <Stop offset="1" stopColor={color} stopOpacity={CHART_GRADIENT_END_OPACITY} />
  </LinearGradient>
);

export { ChartFadeGradient };
