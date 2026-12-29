import React from 'react';
import { CHART_GRADIENT_END_OPACITY } from '../CommonChartComponents/tokens';

/**
 * A top-to-bottom fade in one colour: `topOpacity` at the top, `bottomOpacity` (nothing, unless
 * set) at the bottom. Line washes, area fills and reference bands paint with it.
 */
const ChartFadeGradient = ({
  id,
  color,
  topOpacity,
  bottomOpacity = CHART_GRADIENT_END_OPACITY,
  topStopRef,
}: {
  id: string;
  color: string;
  topOpacity: number;
  bottomOpacity?: number;
  /** For easing the top stop's opacity, as a line's wash does when the line fades on hover. */
  topStopRef?: React.Ref<SVGStopElement>;
}): React.ReactElement => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop ref={topStopRef} offset="0" stopColor={color} stopOpacity={topOpacity} />
    <stop offset="1" stopColor={color} stopOpacity={bottomOpacity} />
  </linearGradient>
);

export { ChartFadeGradient };
