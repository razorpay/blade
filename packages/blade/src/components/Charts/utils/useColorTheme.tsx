import type { ColorTheme, ChartName, ChartColorTokenNames, ColorIntensity } from './types';
import { colorSequence } from './tokens';
import { useTheme } from '~components/BladeProvider';
/**
 * The color theme of the chart.
 * @default 'categorical'
 * @description The color theme of the chart.
 */

const useChartsColorTheme = ({
  colorTheme = 'categorical',
  chartName,
  chartDataIndicators = 0,
}: {
  colorTheme?: ColorTheme;
  chartName?: ChartName;
  chartDataIndicators?: number;
}): CategoricalColorToken[] => {
  const { colorScheme } = useTheme();
  // Every chart draws its marks in one colour step: `intense` in light. In dark, `strong`: the dark
  // `intense` gold and green are too close for red-green colour blindness, `strong` keeps them apart.
  // The other steps follow, in case a chart has more series than the 9 colours.
  const intensitySequence: ColorIntensity[] =
    colorScheme === 'dark'
      ? ['strong', 'intense', 'moderate', 'subtle', 'faint']
      : ['intense', 'strong', 'moderate', 'subtle', 'faint'];

  // A single series is the first colour of the sequence: blue.
  if (chartDataIndicators === 1 && chartName !== 'donut') {
    return [`data.background.categorical.${colorSequence[0]}.${intensitySequence[0]}`];
  }
  const colorThemeArray: CategoricalColorToken[] = [];

  // Generate colors based on sequence and intensity
  // For each intensity level, go through all colors
  intensitySequence.forEach((intensity) => {
    colorSequence.forEach((colorName) => {
      const colorValue = `data.background.categorical.${colorName}.${intensity}`;
      colorThemeArray.push(colorValue as CategoricalColorToken);
    });
  });

  if (colorTheme !== 'categorical') {
    console.log(`${colorTheme} is not supported. Blade only supports 'categorical' color theme`);
  }

  return colorThemeArray;
};

/**
 * Color token types for type safety
 */
type CategoricalColorToken = `data.background.categorical.${ChartColorTokenNames}.${ColorIntensity}`;

export default useChartsColorTheme;
