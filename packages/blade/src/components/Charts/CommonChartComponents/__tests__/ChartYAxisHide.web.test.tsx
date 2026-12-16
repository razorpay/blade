import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react';
import { ChartXAxis, ChartYAxis, ChartCartesianGrid, ChartTooltip, ChartLegend } from '..';
import { ChartLineWrapper, ChartLine } from '../../LineChart';
import { ChartAreaWrapper, ChartArea } from '../../AreaChart';
import { ChartBarWrapper, ChartBar } from '../../BarChart';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import { Box } from '~components/Box/Box';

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

const data = [
  { month: 'Jan', online: 4000 },
  { month: 'Feb', online: 3000 },
  { month: 'Mar', online: 9800 },
];

const renderChart = (
  kind: 'line' | 'area' | 'bar',
  labelPosition: 'left' | 'right' | 'overlap',
): HTMLElement => {
  // The wrappers read their direct children, and the children of a fragment.
  const children = [
    <ChartCartesianGrid key="grid" />,
    <ChartXAxis key="x" dataKey="month" />,
    <ChartYAxis key="y" hide labelPosition={labelPosition} />,
    <ChartTooltip key="tooltip" />,
  ];
  const Wrapper = { line: ChartLineWrapper, area: ChartAreaWrapper, bar: ChartBarWrapper }[kind];
  const Series = { line: ChartLine, area: ChartArea, bar: ChartBar }[kind];
  return renderWithTheme(
    <Box width="800px" height="400px">
      <Wrapper data={data}>
        {children}
        <Series dataKey="online" name="Online" />
      </Wrapper>
    </Box>,
  ).container;
};

const gridLines = (container: HTMLElement): Element[] =>
  Array.from(container.querySelectorAll('.recharts-cartesian-grid-horizontal line'));

describe.each(['line', 'area', 'bar'] as const)('ChartYAxis hide on a %s chart', (kind) => {
  it.each(['left', 'right', 'overlap'] as const)(
    'shows no Y labels and no label column with labelPosition %s',
    async (labelPosition) => {
      const container = renderChart(kind, labelPosition);
      await waitFor(() => expect(gridLines(container).length).toBeGreaterThan(0));

      expect(container.querySelector('.recharts-yAxis')).toBeNull();
      // The gridlines still draw, across the full width: no column is kept for the labels.
      gridLines(container).forEach((line) => {
        expect(Number(line.getAttribute('x1'))).toBe(0);
        expect(Number(line.getAttribute('x2'))).toBe(800);
      });
    },
  );

  it('still shows the tooltip on hover', async () => {
    const container = renderChart(kind, 'left');
    await waitFor(() => expect(gridLines(container).length).toBeGreaterThan(0));
    // jsdom has no layout: give the chart its box, so recharts can find the hovered point.
    const wrapper = container.querySelector<HTMLElement>('.recharts-wrapper');
    if (!wrapper) throw new Error('Expected the recharts wrapper.');
    wrapper.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 800,
        bottom: 400,
        width: 800,
        height: 400,
      } as DOMRect);
    Object.defineProperty(wrapper, 'offsetWidth', { value: 800 });
    Object.defineProperty(wrapper, 'offsetHeight', { value: 400 });

    fireEvent.mouseMove(wrapper, { clientX: 400, clientY: 200 });

    await waitFor(() =>
      expect(container.querySelector('.recharts-tooltip-wrapper')).toHaveStyle({
        visibility: 'visible',
      }),
    );
    expect(container.querySelector('.recharts-tooltip-wrapper')?.textContent).toContain('Feb');
  });
});

describe('a top legend over a chart with a hidden Y axis', () => {
  it('keeps spacing.5 to the top gridline, with no room for Y labels that are not drawn', async () => {
    const { container } = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartCartesianGrid />
          <ChartXAxis dataKey="month" />
          <ChartYAxis hide />
          <ChartLegend placement="top" />
          <ChartLine dataKey="online" name="Online" />
        </ChartLineWrapper>
      </Box>,
    );
    await waitFor(() => expect(gridLines(container).length).toBeGreaterThan(0));
    const legend = container.querySelector<HTMLElement>('.recharts-legend-wrapper');
    expect(legend?.style.paddingBottom).toBe('16px');
  });
});
