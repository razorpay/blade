import React from 'react';
import { CHART_GRADIENT_END_OPACITY } from '../CommonChartComponents/tokens';

/**
 * A top-to-bottom fade in one colour: `topOpacity` at the top, nothing at the bottom. Line washes
 * and area fills paint with it.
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
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stopColor={color} stopOpacity={topOpacity} />
    <stop offset="1" stopColor={color} stopOpacity={CHART_GRADIENT_END_OPACITY} />
  </linearGradient>
);

export { ChartFadeGradient };
