import React from 'react';
import { render } from '@testing-library/react';
import useChartsColorTheme from '../useColorTheme';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

const getColors = (
  colorScheme: 'light' | 'dark',
  options: Parameters<typeof useChartsColorTheme>[0],
): string[] => {
  let colors: string[] = [];
  const Probe = (): null => {
    colors = useChartsColorTheme(options);
    return null;
  };
  render(
    <BladeProvider themeTokens={bladeTheme} colorScheme={colorScheme}>
      <Probe />
    </BladeProvider>,
  );
  return colors;
};

describe('useChartsColorTheme', () => {
  it('should give every chart the intense step in light, in the chart colour order', () => {
    for (const chartName of ['bar', 'line', 'area', 'donut'] as const) {
      expect(getColors('light', { chartName }).slice(0, 3)).toEqual([
        'data.background.categorical.blue.intense',
        'data.background.categorical.green.intense',
        'data.background.categorical.gold.intense',
      ]);
    }
  });

  it('should give the strong step in dark', () => {
    expect(getColors('dark', { chartName: 'bar' }).slice(0, 2)).toEqual([
      'data.background.categorical.blue.strong',
      'data.background.categorical.green.strong',
    ]);
  });

  it('should draw a single series in blue, the first colour', () => {
    expect(getColors('light', { chartName: 'bar', chartDataIndicators: 1 })).toEqual([
      'data.background.categorical.blue.intense',
    ]);
    expect(getColors('dark', { chartName: 'line', chartDataIndicators: 1 })).toEqual([
      'data.background.categorical.blue.strong',
    ]);
  });
});
