import getIn from '~utils/lodashButBetter/get';
import type { Theme } from '~components/BladeProvider';
import {
  ACTIVE_DOT_FILL_COLOR,
  ACTIVE_DOT_RADIUS,
  ACTIVE_DOT_RING_WIDTH,
} from '../CommonChartComponents/tokens';

/**
 * The hovered point on a line or area: an 8px dot in the surface colour with a 2px ring in the
 * series colour. The props are the same for recharts' `activeDot` and react-native-svg's `Circle`.
 */
const getActiveDotStyle = (
  theme: Theme,
  seriesColor: string,
): { r: number; fill: string; stroke: string; strokeWidth: number } => ({
  r: ACTIVE_DOT_RADIUS,
  fill: getIn(theme.colors, ACTIVE_DOT_FILL_COLOR),
  stroke: seriesColor,
  strokeWidth: ACTIVE_DOT_RING_WIDTH,
});

export { getActiveDotStyle };
