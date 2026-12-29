import type { ChartsCategoricalColorToken, ChartSequentialColorToken } from '../types';

type DataColorMapping = Record<
  string,
  {
    colorToken?: ChartsCategoricalColorToken | ChartSequentialColorToken | undefined;
    isCustomColor: boolean;
  }
>;

/**
 * Assigns colors to dataColorMapping based on theme colors. A key with no colour gets the theme
 * colour at its index, so a single series gets the first: blue, in the step for the colour scheme.
 * @param dataColorMapping - The data color mapping object to modify
 * @param themeColors - Array of theme colors to assign
 * @returns The modified dataColorMapping object
 */
export const assignDataColorMapping = (
  dataColorMapping: DataColorMapping,
  themeColors: ChartsCategoricalColorToken[],
): DataColorMapping => {
  // Assign theme colors to the dataColorMapping, if no color is assigned.
  Object.keys(dataColorMapping).forEach((key, index) => {
    if (!dataColorMapping[key]?.colorToken) {
      dataColorMapping[key] = {
        colorToken: themeColors[index],
        isCustomColor: false,
      };
    }
  });

  return dataColorMapping;
};
