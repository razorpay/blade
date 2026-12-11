import type { DataColorCategories } from '~tokens/theme/theme';
import type {
  ChartsCategoricalColorToken,
  ChartSequentialColorToken,
} from '../CommonChartComponents/types';
import { LEGEND_SWATCH_END_OPACITY } from '../CommonChartComponents/tokens';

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
 * - Donut slices: the series colour to its `.subtle` step, as a slice runs from its edge to the
 *   hole. A sequential colour has no subtle step and stays flat.
 */
const getLegendSwatchFade = (
  colorToken: SwatchColorToken,
  chartName: string | undefined,
): LegendSwatchFade => {
  if (chartName === 'donut') {
    const [, , palette, hue] = colorToken.split('.');
    const endToken: SwatchColorToken =
      palette === 'categorical'
        ? `data.background.categorical.${hue as DataColorCategories}.subtle`
        : colorToken;
    return { startToken: colorToken, endToken, startOpacity: 1, endOpacity: 1 };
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
