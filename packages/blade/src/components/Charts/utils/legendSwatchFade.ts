import type {
  ChartsCategoricalColorToken,
  ChartSequentialColorToken,
} from '../CommonChartComponents/types';
import { LEGEND_SWATCH_END_OPACITY } from '../CommonChartComponents/tokens';
import { getDonutLightColorToken } from '../DonutChart/donutShape';

type SwatchColorToken = ChartsCategoricalColorToken | ChartSequentialColorToken;

/** A legend swatch's top-to-bottom fade: from `startToken` at `startOpacity` to `endToken` at `endOpacity`. */
type LegendSwatchFade = {
  startToken: SwatchColorToken;
  endToken: SwatchColorToken;
  startOpacity: number;
  endOpacity: number;
};

/**
 * The fade a legend swatch draws, so the legend matches its marks.
 *
 * - Bars and areas: the series colour at full strength to 48% (`LEGEND_SWATCH_END_OPACITY`), the
 *   bar's own gradient. An area's fill (24% to nothing) would be invisible at 10px.
 * - Donut slices: the series colour to its slice's light end (`getDonutLightColorToken`), as a slice
 *   runs from its edge to the hole.
 */
const getLegendSwatchFade = (
  colorToken: SwatchColorToken,
  chartName: string | undefined,
): LegendSwatchFade => {
  if (chartName === 'donut') {
    return {
      startToken: colorToken,
      endToken: getDonutLightColorToken(colorToken),
      startOpacity: 1,
      endOpacity: 1,
    };
  }
  return {
    startToken: colorToken,
    endToken: colorToken,
    startOpacity: 1,
    endOpacity: LEGEND_SWATCH_END_OPACITY,
  };
};

export { getLegendSwatchFade };
export type { LegendSwatchFade };
