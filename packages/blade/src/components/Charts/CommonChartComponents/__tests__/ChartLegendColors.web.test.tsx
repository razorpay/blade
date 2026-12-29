import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { ChartLegend } from '../CommonChartComponents';
import { ChartAreaWrapper, ChartArea } from '../../AreaChart';
import { ChartBarWrapper, ChartBar } from '../../BarChart';
import { ChartDonutWrapper, ChartDonut, ChartDonutCell } from '../../DonutChart';
import { ChartLineWrapper, ChartLine } from '../../LineChart';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

jest.mock('recharts', () => {
  const OriginalModule = jest.requireActual('recharts');
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <OriginalModule.ResponsiveContainer width={800} height={400}>
        {children}
      </OriginalModule.ResponsiveContainer>
    ),
  };
});

const seriesData = [
  { month: 'Jan', a: 40, b: 20 },
  { month: 'Feb', a: 30, b: 10 },
];
// Names in alphabetical order: recharts sorts the legend by name.
const donutData = [
  { name: 'A', value: 40 },
  { name: 'B', value: 20 },
];

/**
 * jsdom rewrites (and rounds) a colour set in `style` but not one in an SVG attribute, so both go
 * through `style` before they are compared.
 */
const normalise = (color: string | null): string => {
  const element = document.createElement('span');
  element.style.color = color ?? '';
  return element.style.color;
};

const renderChart = (
  chart: React.ReactElement,
  colorScheme: 'light' | 'dark' = 'light',
): HTMLElement =>
  render(
    <BladeProvider themeTokens={bladeTheme} colorScheme={colorScheme}>
      {chart}
    </BladeProvider>,
  ).container;

/** A line swatch's stroke, or the colour a fading swatch starts from. */
const getSwatchColors = (container: HTMLElement): string[] =>
  Array.from(container.querySelectorAll('.recharts-legend-wrapper button')).map((item) => {
    const line = item.querySelector('line');
    return normalise(
      line
        ? line.getAttribute('stroke')
        : item.querySelector('[data-blade-legend-swatch] stop')!.getAttribute('stop-color'),
    );
  });

const getAttributeColors = (container: HTMLElement, selector: string, name: string): string[] =>
  Array.from(container.querySelectorAll(selector))
    .map((element) => element.getAttribute(name))
    .filter((color) => color !== 'transparent' && color !== 'none')
    .map(normalise);

const getBarColors = (container: HTMLElement): string[] =>
  Array.from(
    new Set(
      // The bars' own gradients: the legend swatches have gradients too.
      getAttributeColors(container, '.recharts-surface stop', 'stop-color'),
    ),
  );

// A slice's gradient ends in its own colour, at the outer edge.
const getSliceColors = (container: HTMLElement): string[] =>
  getAttributeColors(container, '.recharts-pie-sector stop:last-child', 'stop-color');

describe('chart legend colours', () => {
  it.each(['light', 'dark'] as const)('should match the bars in %s mode', (colorScheme) => {
    const container = renderChart(
      <ChartBarWrapper data={seriesData}>
        <ChartBar dataKey="a" />
        <ChartBar dataKey="b" color="data.background.categorical.purple.moderate" />
        <ChartLegend />
      </ChartBarWrapper>,
      colorScheme,
    );
    expect(getSwatchColors(container)).toHaveLength(2);
    expect(getSwatchColors(container)).toEqual(getBarColors(container));
  });

  it.each(['light', 'dark'] as const)(
    'should match the donut slices in %s mode',
    async (colorScheme) => {
      const container = renderChart(
        <ChartDonutWrapper>
          <ChartDonut data={donutData} dataKey="value" nameKey="name" />
          <ChartLegend />
        </ChartDonutWrapper>,
        colorScheme,
      );
      // The slices grow in, so they are not there on the first render.
      await waitFor(() => expect(getSliceColors(container)).toHaveLength(2));
      expect(getSwatchColors(container)).toEqual(getSliceColors(container));
    },
  );

  it('should match donut slices with custom colours', async () => {
    const container = renderChart(
      <ChartDonutWrapper>
        <ChartDonut data={donutData} dataKey="value" nameKey="name">
          <ChartDonutCell color="data.background.categorical.gold.faint" />
          <ChartDonutCell color="data.background.sequential.blue.300" />
        </ChartDonut>
        <ChartLegend />
      </ChartDonutWrapper>,
    );
    // The slices grow in, so they are not there on the first render.
    await waitFor(() => expect(getSliceColors(container)).toHaveLength(2));
    expect(getSwatchColors(container)).toEqual(getSliceColors(container));
  });

  it('should match the slices of a donut with more slices than colours', async () => {
    const manySlices = Array.from('ABCDEFGHIJK', (name) => ({ name, value: 10 }));
    const container = renderChart(
      <ChartDonutWrapper>
        <ChartDonut data={manySlices} dataKey="value" nameKey="name" />
        <ChartLegend />
      </ChartDonutWrapper>,
    );
    // The slices grow in, so they are not there on the first render.
    await waitFor(() => expect(getSliceColors(container)).toHaveLength(11));
    expect(getSwatchColors(container)).toEqual(getSliceColors(container));
  });

  it('should match lines with custom colours', () => {
    const container = renderChart(
      <ChartLineWrapper data={seriesData}>
        <ChartLine dataKey="a" color="data.background.categorical.green.moderate" />
        <ChartLine dataKey="b" />
        <ChartLegend />
      </ChartLineWrapper>,
    );
    expect(getSwatchColors(container)).toHaveLength(2);
    expect(getSwatchColors(container)).toEqual(
      getAttributeColors(container, '.recharts-line-curve', 'stroke'),
    );
  });

  it('should match areas, which draw a custom colour in its darkest step', () => {
    const container = renderChart(
      <ChartAreaWrapper data={seriesData}>
        <ChartArea dataKey="a" name="A" color="data.background.categorical.green.moderate" />
        <ChartArea dataKey="b" name="B" color="data.background.sequential.blue.300" />
        <ChartLegend />
      </ChartAreaWrapper>,
    );
    expect(getSwatchColors(container)).toHaveLength(2);
    expect(getSwatchColors(container)).toEqual(
      getAttributeColors(container, '.recharts-area-curve', 'stroke'),
    );
  });
});
