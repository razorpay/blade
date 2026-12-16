import React from 'react';
import { waitFor } from '@testing-library/react';
import { GenUIProvider } from '../GenUIProvider';
import { GenUISchemaRenderer } from '../GenUISchemaRenderer';
import type { GenUIComponent } from '../GenUIComponents';
import renderWithTheme from '~utils/testing/renderWithTheme.web';

// The chart width of each test. recharts measures nothing in jsdom, so the container is fixed.
let mockChartWidth = 360;
jest.mock('recharts', () => {
  const OriginalModule = jest.requireActual('recharts');
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <OriginalModule.ResponsiveContainer width={mockChartWidth} height={240}>
        {children}
      </OriginalModule.ResponsiveContainer>
    ),
  };
});

const chart = (chartType: 'bar' | 'line' | 'area'): GenUIComponent[] => [
  ({
    component: 'CHART',
    chartType,
    variant: 'full',
    xAxis: 'month',
    valueFormatter: { type: 'currency' },
    data: [
      { month: 'Jan', collected: 40000 },
      { month: 'Feb', collected: 90000 },
      { month: 'Mar', collected: 120000 },
    ],
  } as unknown) as GenUIComponent,
];

/** Renders a GenUI CHART in a box of `width`, with Blade's real chart. */
const renderAtWidth = (width: number, chartType: 'bar' | 'line' | 'area'): HTMLElement => {
  mockChartWidth = width;
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(({
    width,
    height: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as unknown) as DOMRect);
  return renderWithTheme(
    <GenUIProvider>
      <GenUISchemaRenderer components={chart(chartType)} isAnimating={false} />
    </GenUIProvider>,
  ).container;
};

afterEach(() => jest.restoreAllMocks());

describe('<GenUI /> CHART border with the Blade default', () => {
  const gridLines = (container: HTMLElement): Element[] =>
    Array.from(container.querySelectorAll('.recharts-cartesian-grid-horizontal line'));

  it.each(['bar', 'line', 'area'] as const)(
    'draws no border on a narrow %s chart, though it has axes',
    async (chartType) => {
      const container = renderAtWidth(360, chartType);
      await waitFor(() => expect(gridLines(container).length).toBeGreaterThan(0));
      expect(container.querySelector('[data-blade-chart-plot-border]')).toBeNull();
    },
  );

  it('draws the border on a wide chart', async () => {
    const container = renderAtWidth(800, 'line');
    await waitFor(() =>
      expect(container.querySelector('[data-blade-chart-plot-border]')).not.toBeNull(),
    );
  });
});
