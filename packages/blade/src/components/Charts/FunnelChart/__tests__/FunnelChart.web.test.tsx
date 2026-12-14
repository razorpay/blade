import React from 'react';
import { ChartFunnelWrapper, ChartFunnel } from '../FunnelChart';
import { ChartTooltip } from '../../CommonChartComponents';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';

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

const steps = [
  { step: 'Carts abandoned', count: 34 },
  { step: 'Calls made', count: 19 },
  { step: 'Calls connected', count: 19 },
  { step: 'Ordered within 24 hours', count: 5 },
];

const Funnel = ({
  tooltip = <ChartTooltip />,
}: {
  tooltip?: React.ReactElement;
}): React.ReactElement => (
  <ChartFunnelWrapper data={steps} testID="funnel">
    {tooltip}
    <ChartFunnel dataKey="count" nameKey="step" />
  </ChartFunnelWrapper>
);

describe('<ChartFunnelWrapper />', () => {
  // Label widths are measured on a canvas, from the fonts of the machine running the test, so a
  // Mac and CI measure them a little differently. Without a canvas, Blade uses its own estimate of
  // a text's width, which is the same everywhere.
  beforeAll(() => {
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('should draw one stage per step, with its count, share and name', () => {
    const { container, getByText, getAllByText } = renderWithTheme(<Funnel />);
    expect(container.querySelectorAll('.recharts-funnel-trapezoid')).toHaveLength(4);
    expect(getByText('Calls made')).toBeInTheDocument();
    expect(getAllByText('19')).toHaveLength(2);
    expect(getByText('15%')).toBeInTheDocument();
    expect(getByText('Ordered within 24 hours')).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('should step each stage deeper, from the lightest step to full', () => {
    const { container } = renderWithTheme(<Funnel />);
    const opacities = Array.from(
      container.querySelectorAll('.recharts-funnel-trapezoid [role="img"] > path'),
    ).map((path) => Number(path.getAttribute('fill-opacity')));
    expect(opacities[0]).toBe(0.32);
    expect(opacities[opacities.length - 1]).toBe(1);
    expect([...opacities].sort((a, b) => a - b)).toEqual(opacities);
  });

  it('should flow to the right with orientation horizontal', () => {
    const firstX = (container: HTMLElement): number[] =>
      Array.from(
        container.querySelectorAll('.recharts-funnel-trapezoid [role="img"] > path'),
      ).map((path) => Number(/^M([\d.]+)/.exec(path.getAttribute('d') ?? '')?.[1]));
    const { container } = renderWithTheme(
      <ChartFunnelWrapper data={steps} orientation="horizontal">
        <ChartFunnel dataKey="count" nameKey="step" />
      </ChartFunnelWrapper>,
    );
    const xs = firstX(container);
    expect(xs).toHaveLength(4);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    expect(new Set(xs).size).toBe(4);
  });

  it('should show the step and its count in the tooltip', () => {
    const { container } = renderWithTheme(<Funnel tooltip={<ChartTooltip defaultIndex={1} />} />);
    const tooltip = container.querySelector('.recharts-tooltip-wrapper');
    expect(tooltip).toHaveTextContent('Calls made');
    expect(tooltip).toHaveTextContent('19');
  });

  it('should draw nothing for empty data', () => {
    const { container } = renderWithTheme(
      <ChartFunnelWrapper data={[]}>
        <ChartFunnel dataKey="count" nameKey="step" />
      </ChartFunnelWrapper>,
    );
    expect(container.querySelectorAll('.recharts-funnel-trapezoid')).toHaveLength(0);
  });

  it('should name each step for screen readers', () => {
    const { getByRole } = renderWithTheme(<Funnel />);
    expect(getByRole('img', { name: 'Calls made · 19 · 56%' })).toBeInTheDocument();
  });

  it('should not add a keyboard stop with no keyboard behaviour', () => {
    const { container } = renderWithTheme(<Funnel />);
    expect(container.querySelector('[role="application"]')).toBeNull();
    expect(container.querySelector('svg[tabindex]')).toBeNull();
  });

  it('should throw without a ChartFunnel', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      renderWithTheme(
        <ChartFunnelWrapper data={steps}>
          <ChartTooltip />
        </ChartFunnelWrapper>,
      ),
    ).toThrow('ChartFunnelWrapper needs exactly one ChartFunnel child');
  });

  it('should throw with two ChartFunnel children', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      renderWithTheme(
        <ChartFunnelWrapper data={steps}>
          <ChartFunnel dataKey="count" nameKey="step" />
          <ChartFunnel dataKey="count" nameKey="step" />
        </ChartFunnelWrapper>,
      ),
    ).toThrow('exactly one ChartFunnel');
  });

  it('should throw when dataKey or nameKey is not in the data', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      renderWithTheme(
        <ChartFunnelWrapper data={steps}>
          <ChartFunnel dataKey="count" nameKey="stage" />
        </ChartFunnelWrapper>,
      ),
    ).toThrow('nameKey "stage"');
  });

  it('should throw when no row has the dataKey', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      renderWithTheme(
        <ChartFunnelWrapper
          data={[
            { step: 'A', count: 5 },
            { step: 'B', count: 3 },
          ]}
        >
          <ChartFunnel dataKey="cnt" nameKey="step" />
        </ChartFunnelWrapper>,
      ),
    ).toThrow('dataKey "cnt"');
  });

  it('should count a row without the dataKey as 0', () => {
    const { getByRole } = renderWithTheme(
      <ChartFunnelWrapper data={[{ step: 'A', count: 5 }, { step: 'B' }]}>
        <ChartFunnel dataKey="count" nameKey="step" />
      </ChartFunnelWrapper>,
    );
    expect(getByRole('img', { name: 'B · 0 · 0%' })).toBeInTheDocument();
  });

  it('should fill the steps with the given color', () => {
    const getFill = (container: HTMLElement): string | null | undefined =>
      container.querySelector('.recharts-funnel-trapezoid path')?.getAttribute('fill');
    const { container: defaultContainer } = renderWithTheme(<Funnel />);
    const { container } = renderWithTheme(
      <ChartFunnelWrapper data={steps}>
        <ChartFunnel
          dataKey="count"
          nameKey="step"
          color="data.background.categorical.green.moderate"
        />
      </ChartFunnelWrapper>,
    );
    expect(getFill(container)).toBeTruthy();
    expect(getFill(container)).not.toBe(getFill(defaultContainer));
  });

  it('should not have accessibility violations', async () => {
    const { container } = renderWithTheme(<Funnel />);
    await assertAccessible(container);
  });
});
