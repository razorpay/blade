import React from 'react';
import { waitFor } from '@testing-library/react';
import { ChartXAxis, ChartYAxis, ChartCartesianGrid, ChartLegend } from '..';
import { ChartLineWrapper, ChartLine } from '../../LineChart';
import { ChartAreaWrapper, ChartArea } from '../../AreaChart';
import { ChartBarWrapper, ChartBar } from '../../BarChart';
import { ChartDonutWrapper, ChartDonut } from '../../DonutChart';
import { border } from '~tokens/global';
import { bladeTheme, bladeNeutralTheme, createTheme } from '~tokens/theme';
import type { ChartWrapperDisplayProps } from '../types';
import type { ChartChildDisplayProps } from '../chartDisplayOptions';
import { resolveChartDisplayOptions } from '../chartDisplayOptions';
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
  { month: 'Jan', online: 4000, offline: 2400 },
  { month: 'Feb', online: 3000, offline: 1398 },
  { month: 'Mar', online: 9800, offline: 2000 },
  { month: 'Apr', online: 3908, offline: 2780 },
];

type Kind = 'line' | 'area' | 'bar';

/**
 * The display options of a test chart. `valueFormat` sits on the wrapper. The others sit on the
 * children: `showBorder`, `gridlineWidth` (`lineWidth`) and `yGridlines` (`horizontal`) on
 * ChartCartesianGrid, `yLabelPosition` (`labelPosition`) on ChartYAxis, `legendPlacement`
 * (`placement`) and `legendGap` (`gap`) on ChartLegend.
 */
type DisplayInput = ChartWrapperDisplayProps & ChartChildDisplayProps;

/** The grid props of the display options. */
const gridProps = ({
  showBorder,
  gridlineWidth,
  yGridlines,
}: ChartChildDisplayProps): React.ComponentProps<typeof ChartCartesianGrid> => ({
  showBorder,
  lineWidth: gridlineWidth,
  ...(yGridlines === false ? { horizontal: false } : {}),
});

const renderChart = (
  kind: Kind,
  { valueFormat, yLabelPosition, legendPlacement, legendGap, ...gridDisplay }: DisplayInput = {},
  { strokeStyle = 'solid' }: { strokeStyle?: 'solid' | 'dashed' | 'dotted' } = {},
): HTMLElement => {
  // The wrappers read their direct children, and the children of a fragment.
  const common = [
    <ChartCartesianGrid key="grid" {...gridProps(gridDisplay)} />,
    <ChartXAxis key="x" dataKey="month" />,
    <ChartYAxis key="y" labelPosition={yLabelPosition} />,
    <ChartLegend key="legend" placement={legendPlacement} gap={legendGap} />,
  ];
  const display = { valueFormat };
  if (kind === 'line') {
    return renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data} {...display}>
          {common}
          <ChartLine dataKey="online" name="Online" />
          <ChartLine dataKey="offline" name="Offline" strokeStyle={strokeStyle} />
        </ChartLineWrapper>
      </Box>,
    ).container;
  }
  if (kind === 'area') {
    return renderWithTheme(
      <Box width="800px" height="400px">
        <ChartAreaWrapper data={data} {...display}>
          {common}
          <ChartArea dataKey="online" name="Online" />
          <ChartArea dataKey="offline" name="Offline" />
        </ChartAreaWrapper>
      </Box>,
    ).container;
  }
  return renderWithTheme(
    <Box width="800px" height="400px">
      <ChartBarWrapper data={data} {...display}>
        {common}
        <ChartBar dataKey="online" name="Online" />
        <ChartBar dataKey="offline" name="Offline" />
      </ChartBarWrapper>
    </Box>,
  ).container;
};

const yTicks = (container: HTMLElement): Element[] =>
  Array.from(
    container.querySelectorAll('.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value'),
  );
const gridLines = (container: HTMLElement): Element[] =>
  Array.from(container.querySelectorAll('.recharts-cartesian-grid-horizontal line'));
const yAxisLine = (container: HTMLElement): Element | null =>
  container.querySelector('.recharts-yAxis .recharts-cartesian-axis-line');
const xAxisLine = (container: HTMLElement): Element | null =>
  container.querySelector('.recharts-xAxis .recharts-cartesian-axis-line');
const borderLine = (
  container: HTMLElement,
  side: 'top' | 'left' | 'right' | 'bottom',
): Element | null => container.querySelector(`[data-blade-chart-plot-border-side="${side}"]`);

const legendWrapper = (container: HTMLElement): HTMLElement | null =>
  container.querySelector<HTMLElement>('.recharts-legend-wrapper');
const legendSwatches = (container: HTMLElement, style: string): Element[] =>
  Array.from(
    legendWrapper(container)?.querySelectorAll(`[data-blade-legend-swatch="${style}"]`) ?? [],
  );
const surface = (container: HTMLElement): HTMLElement | null =>
  container.querySelector<HTMLElement>('[data-blade-chart-y-labels]');

const ready = async (container: HTMLElement): Promise<void> => {
  await waitFor(() => expect(yTicks(container).length).toBeGreaterThan(0));
  await waitFor(() => expect(legendWrapper(container)?.textContent).toContain('Online'));
};

/** True when a CSS rule on the page, for a selector under the element's class, sets `declaration`. */
const hasRule = (element: Element | null, declaration: string, selector: string): boolean => {
  const classes = Array.from(element?.classList ?? []);
  return Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
    .some((rule) => {
      const [head, body] = rule.split('{');
      return (
        classes.some((name) => head.includes(`.${name}`)) &&
        head.includes(selector) &&
        body.includes(declaration)
      );
    });
};

describe('resolveChartDisplayOptions', () => {
  const resolve = (
    props: ChartChildDisplayProps,
    options?: { isVerticalBar?: boolean; isBar?: boolean; isDonut?: boolean },
  ): ReturnType<typeof resolveChartDisplayOptions> => resolveChartDisplayOptions(props, options);

  it('has no border with no axis, left labels and thinner gridlines with no props', () => {
    expect(resolve({})).toEqual({
      showBorder: false,
      isBorderSet: false,
      isVerticalBar: false,
      hasYLabels: false,
      yLabelPosition: 'left',
      yGridlines: true,
      gridlineWidth: 'thinner',
      legendPlacement: undefined,
      legendGap: 'spacing.5',
    });
  });

  it('keeps an explicit prop', () => {
    expect(
      resolve({ showBorder: true, gridlineWidth: 'thin', yLabelPosition: 'right' }),
    ).toMatchObject({ showBorder: true, gridlineWidth: 'thin', yLabelPosition: 'right' });
    expect(resolve({ yLabelPosition: 'overlap' }).yLabelPosition).toBe('overlap');
  });

  it('has a border by default with an axis, and an explicit showBorder wins', () => {
    expect(resolve({ hasAxis: true }).showBorder).toBe(true);
    expect(resolve({ hasAxis: true, showBorder: false }).showBorder).toBe(false);
    expect(resolve({ hasAxis: false, showBorder: true }).showBorder).toBe(true);
  });

  it('shows overlap as left with a set border only', () => {
    expect(resolve({ hasAxis: true, showBorder: true, yLabelPosition: 'overlap' })).toMatchObject({
      showBorder: true,
      yLabelPosition: 'left',
    });
    // With the default border, overlap wins and the border turns off.
    expect(resolve({ hasAxis: true, yLabelPosition: 'overlap' })).toMatchObject({
      showBorder: false,
      yLabelPosition: 'overlap',
    });
    expect(resolve({ showBorder: false, yLabelPosition: 'overlap' }).yLabelPosition).toBe(
      'overlap',
    );
  });

  it('keeps right with or without a border', () => {
    expect(resolve({ yLabelPosition: 'right' }).yLabelPosition).toBe('right');
    expect(resolve({ showBorder: true, yLabelPosition: 'right' }).yLabelPosition).toBe('right');
  });

  it('takes a left or right legend on a donut only', () => {
    expect(resolve({ legendPlacement: 'left' }).legendPlacement).toBeUndefined();
    expect(resolve({ legendPlacement: 'top' }).legendPlacement).toBe('top');
    expect(resolve({ legendPlacement: 'right' }, { isDonut: true }).legendPlacement).toBe('right');
  });

  it('shows overlap as left on a bar chart, with the default border', () => {
    expect(resolve({ hasAxis: true, yLabelPosition: 'overlap' }, { isBar: true })).toMatchObject({
      yLabelPosition: 'left',
      showBorder: true,
    });
    // `right` stays: a column right of the plot does not meet the bars.
    expect(resolve({ yLabelPosition: 'right' }, { isBar: true }).yLabelPosition).toBe('right');
    // Line and area charts keep overlap.
    expect(resolve({ hasAxis: true, yLabelPosition: 'overlap' }).yLabelPosition).toBe('overlap');
  });

  it('keeps a left column on a vertical bar chart, and takes its border', () => {
    expect(resolve({ yLabelPosition: 'right' }, { isVerticalBar: true })).toMatchObject({
      yLabelPosition: 'left',
      isVerticalBar: true,
      showBorder: false,
    });
    expect(
      resolve({ hasAxis: true, yLabelPosition: 'overlap' }, { isVerticalBar: true }).showBorder,
    ).toBe(true);
    expect(resolve({ yLabelPosition: 'overlap' }, { isVerticalBar: true }).yLabelPosition).toBe(
      'left',
    );
    expect(resolve({ showBorder: true }, { isVerticalBar: true }).showBorder).toBe(true);
  });
});

describe.each(['line', 'area', 'bar'] as const)('display controls on a %s chart', (kind) => {
  it('puts the Y labels in a left column with no display props, and no fixed gutter', async () => {
    const container = renderChart(kind);
    await ready(container);

    expect(surface(container)?.getAttribute('data-blade-chart-y-labels')).toBe('left');
    // The column starts at the content edge. Labels align towards the axis, spacing.3 before it.
    const gridStart = Math.min(...gridLines(container).map((l) => Number(l.getAttribute('x1'))));
    yTicks(container).forEach((tick) => {
      expect(tick.getAttribute('text-anchor')).toBe('end');
      expect(Number(tick.getAttribute('x'))).toBe(gridStart - 8);
    });
    // jsdom measures no text, so the column is the 8px gap only. Not the old 5px + 60px.
    expect(gridStart).toBe(8);
    // thinner gridlines by default.
    gridLines(container).forEach((line) => expect(line.getAttribute('stroke-width')).toBe('0.5'));
    expect(yTicks(container)[0].getAttribute('font-size')).toBe('12');
    expect(legendWrapper(container)?.style.bottom).not.toBe('');
    expect(container.querySelector('[data-blade-legend-placement]')).toBeNull();
  });

  it('has a border and no axis line by default, with an axis', async () => {
    const container = renderChart(kind);
    await ready(container);

    expect(yAxisLine(container)).toBeNull();
    expect(xAxisLine(container)).toBeNull();
    expect(surface(container)?.getAttribute('data-blade-chart-border')).toBe('true');
    const bottom = borderLine(container, 'bottom');
    expect(borderLine(container, 'left')).not.toBeNull();
    expect(borderLine(container, 'right')).not.toBeNull();
    // The gridline colour and width: nothing gets darker.
    expect(bottom?.getAttribute('stroke')).toBe(gridLines(container)[0].getAttribute('stroke'));
    expect(bottom?.getAttribute('stroke-width')).toBe('0.5');
  });

  it('has no border with showBorder false: the bottom gridline is the baseline', async () => {
    const container = renderChart(kind, { showBorder: false });
    await ready(container);

    expect(container.querySelector('[data-blade-chart-plot-border]')).toBeNull();
    expect(surface(container)?.hasAttribute('data-blade-chart-border')).toBe(false);
    const gridYs = gridLines(container).map((l) => Number(l.getAttribute('y1')));
    const plotBottom = Math.max(...gridYs);
    expect(gridYs.filter((y) => y === plotBottom)).toHaveLength(1);
  });

  it('draws the border on all 4 sides, each once, with showBorder', async () => {
    const container = renderChart(kind, { showBorder: true });
    await ready(container);

    expect(yAxisLine(container)).toBeNull();
    expect(xAxisLine(container)).toBeNull();
    expect(surface(container)?.getAttribute('data-blade-chart-border')).toBe('true');
    const left = borderLine(container, 'left');
    const right = borderLine(container, 'right');
    const bottom = borderLine(container, 'bottom');
    const top = borderLine(container, 'top');
    const lines = gridLines(container);
    const gridStart = Math.min(...lines.map((l) => Number(l.getAttribute('x1'))));
    const gridEnd = Math.max(...lines.map((l) => Number(l.getAttribute('x2'))));
    expect(Number(left?.getAttribute('x1'))).toBe(gridStart);
    expect(Number(right?.getAttribute('x1'))).toBe(gridEnd);
    expect(Number(bottom?.getAttribute('x1'))).toBe(gridStart);
    expect(Number(bottom?.getAttribute('x2'))).toBe(gridEnd);
    expect(Number(top?.getAttribute('x1'))).toBe(gridStart);
    expect(Number(top?.getAttribute('x2'))).toBe(gridEnd);
    expect(Number(top?.getAttribute('y1'))).toBe(Number(left?.getAttribute('y1')));
    // The gridlines at the top and at the base are left out, so each border line is drawn once.
    const baseY = Number(bottom?.getAttribute('y1'));
    const topY = Number(top?.getAttribute('y1'));
    lines.forEach((line) => {
      expect(Number(line.getAttribute('y1'))).toBeLessThan(baseY);
      expect(Number(line.getAttribute('y1'))).toBeGreaterThan(topY);
    });
    // The colour and the width of the gridlines.
    [left, right, bottom, top].forEach((line) => {
      expect(line?.getAttribute('stroke')).toBe(lines[0].getAttribute('stroke'));
      expect(line?.getAttribute('stroke-width')).toBe('0.5');
    });
  });

  it('draws the border at the gridline width, and with no gridlines', async () => {
    const thin = renderChart(kind, { showBorder: true, gridlineWidth: 'thin' });
    await ready(thin);
    expect(borderLine(thin, 'bottom')?.getAttribute('stroke-width')).toBe('1');

    const noGrid = renderChart(kind, { showBorder: true, yGridlines: false });
    await ready(noGrid);
    expect(gridLines(noGrid)).toHaveLength(0);
    expect(borderLine(noGrid, 'bottom')).not.toBeNull();
    expect(borderLine(noGrid, 'top')).not.toBeNull();
  });

  it('puts the Y labels in a left column with overlap and a border', async () => {
    const container = renderChart(kind, { showBorder: true, yLabelPosition: 'overlap' });
    await ready(container);
    expect(surface(container)?.getAttribute('data-blade-chart-y-labels')).toBe('left');
  });

  it('puts the Y labels in a column left of the plot with yLabelPosition left', async () => {
    const container = renderChart(kind, { yLabelPosition: 'left' });
    await ready(container);

    expect(surface(container)?.getAttribute('data-blade-chart-y-labels')).toBe('left');
    const gridStart = Math.min(...gridLines(container).map((l) => Number(l.getAttribute('x1'))));
    yTicks(container).forEach((tick) => {
      // Aligned towards the axis, spacing.3 before the plot.
      expect(tick.getAttribute('text-anchor')).toBe('end');
      expect(Number(tick.getAttribute('x'))).toBe(gridStart - 8);
    });
    expect(hasRule(surface(container), 'font-variant-numeric: tabular-nums', 'tick-value')).toBe(
      true,
    );
  });

  it('puts the Y labels in a column right of the plot with yLabelPosition right', async () => {
    const container = renderChart(kind, { yLabelPosition: 'right' });
    await ready(container);

    expect(surface(container)?.getAttribute('data-blade-chart-y-labels')).toBe('right');
    const gridEnd = Math.max(...gridLines(container).map((l) => Number(l.getAttribute('x2'))));
    // The border draws the lines at the top and at the base of the plot, in place of those gridlines.
    const gridYs = [
      ...gridLines(container).map((l) => Number(l.getAttribute('y1'))),
      Number(borderLine(container, 'top')?.getAttribute('y1')),
      Number(borderLine(container, 'bottom')?.getAttribute('y1')),
    ];
    yTicks(container).forEach((tick) => {
      expect(tick.getAttribute('text-anchor')).toBe('start');
      expect(Number(tick.getAttribute('x'))).toBe(gridEnd + 8);
      expect(gridYs).toContain(Number(tick.getAttribute('y')));
    });
    expect(hasRule(surface(container), 'font-variant-numeric: tabular-nums', 'tick-value')).toBe(
      true,
    );
  });

  it('puts the Y labels inside the plot, with a halo and no border, with overlap', async () => {
    const container = renderChart(kind, { yLabelPosition: 'overlap' });
    await ready(container);

    if (kind === 'bar') {
      // A bar chart shows overlap as left: the bars would hide labels inside the plot.
      expect(surface(container)?.getAttribute('data-blade-chart-y-labels')).toBe('left');
      expect(container.querySelector('[data-blade-chart-plot-border]')).not.toBeNull();
      return;
    }
    expect(surface(container)?.getAttribute('data-blade-chart-y-labels')).toBe('overlap');
    // The default border turns off: overlap wins.
    expect(container.querySelector('[data-blade-chart-plot-border]')).toBeNull();
    yTicks(container).forEach((tick) => {
      expect(tick.getAttribute('text-anchor')).toBe('start');
      expect(tick.getAttribute('paint-order')).toBe('stroke');
    });
  });

  it('hides the horizontal gridlines with yGridlines false', async () => {
    const container = renderChart(kind, { yGridlines: false });
    await ready(container);
    expect(gridLines(container)).toHaveLength(0);
  });

  it.each([
    [{ gridlineWidth: 'thinner' as const }, '0.5'],
    [{ gridlineWidth: 'thin' as const }, '1'],
    [{}, '0.5'],
    [{ showBorder: true, gridlineWidth: 'thin' as const }, '1'],
  ])('draws the gridlines of %p at %spx', async (display, width) => {
    const container = renderChart(kind, display);
    await ready(container);
    gridLines(container).forEach((line) => expect(line.getAttribute('stroke-width')).toBe(width));
  });

  it('puts the legend on top, left-aligned, with legendPlacement top', async () => {
    const container = renderChart(kind, { legendPlacement: 'top' });
    await ready(container);

    const wrapper = legendWrapper(container);
    expect(wrapper?.style.top).not.toBe('');
    expect(wrapper?.style.bottom).toBe('');
    expect(wrapper?.style.left).toBe('0px');
    expect(container.querySelector('[data-blade-legend-placement="top"]')).not.toBeNull();
  });

  it.each([
    // spacing.5, plus the part of the top Y label above the top gridline: ceil(0.615 x 12px).
    [{ legendPlacement: 'top' as const }, 'paddingBottom', '24px'],
    [
      { legendPlacement: 'top' as const, yLabelPosition: 'right' as const },
      'paddingBottom',
      '24px',
    ],
    // overlap: the top gridline is nearest.
    [
      { legendPlacement: 'top' as const, yLabelPosition: 'overlap' as const },
      'paddingBottom',
      '16px',
    ],
    // overlap with no gridlines: the top label is nearest, about 5px under the top of the plot.
    [
      { legendPlacement: 'top' as const, yLabelPosition: 'overlap' as const, yGridlines: false },
      'paddingBottom',
      '12px',
    ],
    // At the bottom: spacing.5 from the X labels.
    [{}, 'paddingTop', '16px'],
  ])(
    'keeps spacing.5 from the legend to the nearest chart element with %p',
    async (display, side, gap) => {
      const container = renderChart(kind, display);
      await ready(container);
      // A bar chart shows overlap as left, so its legend keeps the left-column gap.
      const isBarOverlap = kind === 'bar' && 'yLabelPosition' in display;
      const expected = isBarOverlap && display.yLabelPosition === 'overlap' ? '24px' : gap;
      expect(legendWrapper(container)?.style[side as 'paddingTop' | 'paddingBottom']).toBe(
        expected,
      );
    },
  );
});

describe('legend', () => {
  const legendItems = (container: HTMLElement): Element[] =>
    Array.from(container.querySelectorAll('.recharts-legend-wrapper button'));
  const renderLine = (
    lines: string[],
    { withLegend = true }: { withLegend?: boolean } = {},
  ): HTMLElement =>
    renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartXAxis dataKey="month" />
          <ChartYAxis />
          {withLegend ? <ChartLegend /> : null}
          {lines.map((key) => (
            <ChartLine key={key} dataKey={key} name={key} />
          ))}
        </ChartLineWrapper>
      </Box>,
    ).container;
  const axesReady = async (container: HTMLElement): Promise<void> => {
    await waitFor(() => expect(yTicks(container).length).toBeGreaterThan(0));
  };

  it('shows a ChartLegend child, even for one series', async () => {
    const one = renderLine(['online']);
    await waitFor(() => expect(legendItems(one)).toHaveLength(1));
    const two = renderLine(['online', 'offline']);
    await waitFor(() => expect(legendItems(two)).toHaveLength(2));
  });

  it('shows no legend with no ChartLegend child, even for two series', async () => {
    const two = renderLine(['online', 'offline'], { withLegend: false });
    await axesReady(two);
    expect(legendItems(two)).toHaveLength(0);
  });

  it('takes gap', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartXAxis dataKey="month" />
          <ChartYAxis />
          <ChartLegend gap="spacing.7" />
          <ChartLine dataKey="online" />
          <ChartLine dataKey="offline" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(legendItems(container)).toHaveLength(2));
    expect(legendWrapper(container)?.style.paddingTop).toBe('24px');
  });

  it('takes placement over verticalAlign, and warns when both are set', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartXAxis dataKey="month" />
          <ChartYAxis />
          <ChartLegend placement="top" verticalAlign="bottom" />
          <ChartLine dataKey="online" />
          <ChartLine dataKey="offline" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(legendItems(container)).toHaveLength(2));
    expect(legendWrapper(container)?.style.top).not.toBe('');
    expect(legendWrapper(container)?.style.bottom).toBe('');
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('placement and verticalAlign are both set. placement wins'),
    );
    warn.mockRestore();
  });

  it('keeps verticalAlign with no placement', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartXAxis dataKey="month" />
          <ChartYAxis />
          <ChartLegend verticalAlign="top" />
          <ChartLine dataKey="online" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(legendItems(container)).toHaveLength(1));
    expect(legendWrapper(container)?.style.top).not.toBe('');
  });

  it('shows a left legend at the bottom on a line chart, and warns', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartXAxis dataKey="month" />
          <ChartYAxis />
          <ChartLegend placement="left" />
          <ChartLine dataKey="online" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(legendItems(container)).toHaveLength(1));
    expect(legendWrapper(container)?.style.bottom).not.toBe('');
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('placement="left" works on a donut only'),
    );
    warn.mockRestore();
  });
});

describe('a Blade prop and the recharts prop it sets', () => {
  it('takes lineWidth over strokeWidth on ChartCartesianGrid, and warns', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartCartesianGrid lineWidth="thin" strokeWidth={3} />
          <ChartXAxis dataKey="month" />
          <ChartYAxis />
          <ChartLine dataKey="online" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(gridLines(container).length).toBeGreaterThan(0));
    gridLines(container).forEach((line) => expect(line.getAttribute('stroke-width')).toBe('1'));
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('lineWidth and strokeWidth are both set. lineWidth wins'),
    );
    warn.mockRestore();
  });

  it('keeps strokeWidth on ChartCartesianGrid with no lineWidth', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartCartesianGrid strokeWidth={3} />
          <ChartXAxis dataKey="month" />
          <ChartYAxis />
          <ChartLine dataKey="online" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(gridLines(container).length).toBeGreaterThan(0));
    gridLines(container).forEach((line) => expect(line.getAttribute('stroke-width')).toBe('3'));
  });

  it('takes labelPosition over orientation on ChartYAxis, and warns', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartCartesianGrid />
          <ChartXAxis dataKey="month" />
          <ChartYAxis labelPosition="right" orientation="left" />
          <ChartLine dataKey="online" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(yTicks(container).length).toBeGreaterThan(0));
    expect(surface(container)?.getAttribute('data-blade-chart-y-labels')).toBe('right');
    yTicks(container).forEach((tick) => expect(tick.getAttribute('text-anchor')).toBe('start'));
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('labelPosition and orientation are both set. labelPosition wins'),
    );
    warn.mockRestore();
  });
});

describe('display props inside a fragment', () => {
  const borders = (container: HTMLElement): Element[] =>
    Array.from(container.querySelectorAll('[data-blade-chart-plot-border]'));

  it('draws the default border with an X axis in a fragment', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <>
            <ChartCartesianGrid />
            <ChartXAxis dataKey="month" />
          </>
          <ChartLine dataKey="online" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(borders(container)).toHaveLength(1));
  });

  it('reads the grid and the axes in a nested fragment', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartBarWrapper data={data}>
          <>
            <ChartCartesianGrid lineWidth="thin" />
            <>
              <ChartXAxis dataKey="month" />
              <ChartYAxis labelPosition="right" />
            </>
          </>
          <ChartBar dataKey="online" />
        </ChartBarWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(borders(container)).toHaveLength(1));
    expect(surface(container)?.getAttribute('data-blade-chart-y-labels')).toBe('right');
    expect(borderLine(container, 'bottom')?.getAttribute('stroke-width')).toBe('1');
  });

  it('reads the ChartLegend placement in a fragment', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <>
            <ChartXAxis dataKey="month" />
            <ChartLegend placement="top" />
          </>
          <ChartLine dataKey="online" name="Online" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() =>
      expect(container.querySelector('[data-blade-legend-placement="top"]')).not.toBeNull(),
    );
  });
});

describe('showBorder is drawn once per chart', () => {
  const borders = (container: HTMLElement): Element[] =>
    Array.from(container.querySelectorAll('[data-blade-chart-plot-border]'));

  it.each([
    ['no axis', []],
    [
      'only hidden axes',
      [<ChartXAxis key="x" dataKey="month" hide />, <ChartYAxis key="y" hide />],
    ],
  ])('draws no border by default with %s', async (_, axes) => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartCartesianGrid />
          {axes}
          <ChartLine dataKey="online" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(gridLines(container).length).toBeGreaterThan(0));
    expect(borders(container)).toHaveLength(0);
    expect(surface(container)?.hasAttribute('data-blade-chart-border')).toBe(false);
  });

  it('draws the border by default with an X axis only', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartBarWrapper data={data}>
          <ChartCartesianGrid />
          <ChartXAxis dataKey="month" />
          <ChartBar dataKey="online" />
        </ChartBarWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(borders(container)).toHaveLength(1));
  });

  it('draws the border with no ChartYAxis', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data}>
          <ChartCartesianGrid showBorder />
          <ChartXAxis dataKey="month" />
          <ChartLine dataKey="online" />
        </ChartLineWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(borders(container)).toHaveLength(1));
    expect(borders(container)[0].querySelectorAll('line')).toHaveLength(4);
  });

  it('draws the border once with two Y axes', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartBarWrapper data={data}>
          <ChartCartesianGrid showBorder />
          <ChartXAxis dataKey="month" />
          <ChartYAxis />
          <ChartYAxis yAxisId="second" orientation="right" />
          <ChartBar dataKey="online" />
        </ChartBarWrapper>
      </Box>,
    ).container;
    await waitFor(() => expect(yTicks(container).length).toBeGreaterThan(0));
    expect(borders(container)).toHaveLength(1);
  });
});

describe('horizontal bar chart (layout vertical)', () => {
  const categoryData = [
    { method: 'UPI', amount: 98000 },
    { method: 'Payment links', amount: 18000 },
  ];
  const renderHorizontalBar = ({
    valueFormat,
    yLabelPosition,
    ...gridDisplay
  }: DisplayInput = {}): HTMLElement =>
    renderWithTheme(
      <Box width="800px" height="400px">
        <ChartBarWrapper data={categoryData} layout="vertical" valueFormat={valueFormat}>
          {gridDisplay.showBorder === undefined ? null : (
            <ChartCartesianGrid {...gridProps(gridDisplay)} />
          )}
          <ChartXAxis type="number" />
          <ChartYAxis type="category" dataKey="method" labelPosition={yLabelPosition} />
          <ChartLegend />
          <ChartBar dataKey="amount" name="Online" />
        </ChartBarWrapper>
      </Box>,
    ).container;
  const plotLeft = (container: HTMLElement): number =>
    Number(container.querySelector('defs clipPath rect')?.getAttribute('x'));

  it.each([
    {},
    { showBorder: true },
    { yLabelPosition: 'right' as const },
    { yLabelPosition: 'overlap' as const },
  ])('puts the category names in a tight left column with %p', async (display) => {
    const container = renderHorizontalBar(display);
    await ready(container);

    expect(surface(container)?.getAttribute('data-blade-chart-y-labels')).toBe('left');
    expect(yTicks(container).map((tick) => tick.textContent)).toEqual(['UPI', 'Payment links']);
    yTicks(container).forEach((tick) => {
      expect(tick.getAttribute('text-anchor')).toBe('end');
      expect(Number(tick.getAttribute('x'))).toBe(plotLeft(container) - 8);
    });
    // No fixed gutter: jsdom measures no text, so the column is the 8px gap only.
    expect(plotLeft(container)).toBe(8);
  });

  it('has a border by default, and takes showBorder false', async () => {
    const framed = renderHorizontalBar();
    await ready(framed);
    expect(yAxisLine(framed)).toBeNull();
    expect(borderLine(framed, 'left')).not.toBeNull();
    expect(borderLine(framed, 'right')).not.toBeNull();
    expect(borderLine(framed, 'bottom')).not.toBeNull();

    const plain = renderHorizontalBar({ showBorder: false });
    await ready(plain);
    expect(plain.querySelector('[data-blade-chart-plot-border]')).toBeNull();
  });

  it('writes the X values with valueFormat', async () => {
    const container = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartBarWrapper data={categoryData} layout="vertical" valueFormat={{ type: 'currency' }}>
          <ChartXAxis type="number" />
          <ChartYAxis type="category" dataKey="method" />
          <ChartBar dataKey="amount" name="Online" />
        </ChartBarWrapper>
      </Box>,
    ).container;
    await waitFor(() =>
      expect(container.querySelectorAll('.recharts-xAxis-tick-labels text').length).toBeGreaterThan(
        0,
      ),
    );
    const xLabels = Array.from(container.querySelectorAll('.recharts-xAxis-tick-labels text')).map(
      (text) => text.textContent,
    );
    expect(xLabels).toContain('₹0');
  });

  it('writes the X values with valueFormat', async () => {
    const container = renderHorizontalBar({ valueFormat: { type: 'currency' } });
    await ready(container);
    const xLabels = Array.from(container.querySelectorAll('.recharts-xAxis-tick-labels text')).map(
      (text) => text.textContent,
    );
    expect(xLabels).toContain('₹0');
    expect(xLabels.some((label) => label?.includes('K') || label?.includes('L'))).toBe(true);
  });
});

describe('legend swatch follows the mark', () => {
  it.each(['dashed', 'dotted'] as const)(
    'shows a line swatch for each series of a line chart, %s for the %s series',
    async (strokeStyle) => {
      const container = renderChart('line', {}, { strokeStyle });
      await ready(container);

      const solid = legendSwatches(container, 'solid');
      const styled = legendSwatches(container, strokeStyle);
      expect(solid).toHaveLength(1);
      expect(styled).toHaveLength(1);
      expect(solid[0].querySelector('line')?.getAttribute('stroke-dasharray')).toBeNull();
      expect(styled[0].querySelector('line')?.getAttribute('stroke-dasharray')).toBe(
        border.style[strokeStyle].join(' '),
      );
      // No square swatch in a line chart.
      expect(legendWrapper(container)?.querySelectorAll('span')).toHaveLength(0);
    },
  );

  it('shows two solid line swatches when both lines are solid', async () => {
    const container = renderChart('line');
    await ready(container);
    expect(legendSwatches(container, 'solid')).toHaveLength(2);
  });

  it.each(['area', 'bar'] as const)(
    'shows square swatches that fade like the marks on a %s chart',
    async (kind) => {
      const container = renderChart(kind);
      await ready(container);
      const swatches = legendWrapper(container)?.querySelectorAll(
        '[data-blade-legend-swatch="fade"]',
      );
      expect(swatches).toHaveLength(2);
      // Full colour at the top to 48% at the bottom, the bar's own gradient.
      const stops = Array.from(swatches![0].querySelectorAll('stop'));
      expect(stops.map((stop) => stop.getAttribute('stop-opacity'))).toEqual(['1', '0.48']);
      expect(stops[0].getAttribute('stop-color')).toBe(stops[1].getAttribute('stop-color'));
    },
  );
});

describe('legend controls on a donut chart', () => {
  const donutData = [
    { name: 'UPI', value: 52000 },
    { name: 'Cards', value: 24000 },
  ];
  const renderDonut = (
    props: {
      placement?: 'top' | 'bottom' | 'left' | 'right';
      gap?: 'spacing.8';
    } = {},
  ): HTMLElement =>
    renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper>
          <ChartDonut dataKey="value" nameKey="name" data={donutData} />
          <ChartLegend {...props} />
        </ChartDonutWrapper>
      </Box>,
    ).container;
  const legendText = (container: HTMLElement): Element | null =>
    container.querySelector('.recharts-legend-wrapper p');

  it('keeps the legend at the bottom, centred, with no props', async () => {
    const container = renderDonut();
    await waitFor(() => expect(legendText(container)).not.toBeNull());
    // The legend box starts at the bottom of the ring: one group with the ring.
    await waitFor(() => expect(legendWrapper(container)?.style.top).not.toBe(''));
    expect(legendWrapper(container)?.style.paddingTop).toBe('16px');
    expect(container.querySelector('[data-blade-legend-placement]')).toBeNull();
    // Legend labels are 12px (size.75), as every other chart label.
    expect(window.getComputedStyle(legendText(container)!).fontSize).toBe('0.75rem');
  });

  it('puts the legend on top, centred over the ring, with placement top', async () => {
    const container = renderDonut({ placement: 'top' });
    await waitFor(() => expect(legendText(container)).not.toBeNull());
    // The legend box ends at the top of the ring.
    await waitFor(() => expect(legendWrapper(container)?.style.bottom).not.toBe(''));
    expect(legendWrapper(container)?.style.paddingBottom).toBe('16px');
    expect(container.querySelector('[data-blade-legend-placement="top"]')).not.toBeNull();
  });

  it.each([
    ['right', 'paddingLeft'],
    ['left', 'paddingRight'],
  ] as const)('puts the legend in a column %s of the ring', async (placement, padding) => {
    const container = renderDonut({ placement });
    await waitFor(() => expect(legendText(container)).not.toBeNull());
    await waitFor(() =>
      expect(legendWrapper(container)?.style[placement === 'right' ? 'left' : 'right']).not.toBe(
        '',
      ),
    );
    expect(legendWrapper(container)?.style[padding]).toBe('16px');
    const row = legendWrapper(container)!.querySelector('button')!.parentElement!;
    expect(window.getComputedStyle(row).flexDirection).toBe('column');
  });

  it('takes gap', async () => {
    const container = renderDonut({ gap: 'spacing.8' });
    await waitFor(() => expect(legendText(container)).not.toBeNull());
    expect(legendWrapper(container)?.style.paddingTop).toBe('32px');
  });

  it('shows the legend with a ChartLegend child only, even for one slice', async () => {
    const one = [{ name: 'UPI', value: 52000 }];
    const render = (slices: typeof donutData, withLegend: boolean): HTMLElement =>
      renderWithTheme(
        <Box width="400px" height="400px">
          <ChartDonutWrapper>
            <ChartDonut dataKey="value" nameKey="name" data={slices} />
            {withLegend ? <ChartLegend /> : null}
          </ChartDonutWrapper>
        </Box>,
      ).container;
    const none = render(donutData, false);
    await waitFor(() => expect(none.querySelector('.recharts-pie')).not.toBeNull());
    expect(legendText(none)).toBeNull();
    const explicit = render(one, true);
    await waitFor(() => expect(legendText(explicit)).not.toBeNull());
  });

  it('spaces the legend items spacing.4 apart, with no side padding', async () => {
    const container = renderDonut();
    await waitFor(() => expect(legendText(container)).not.toBeNull());
    const item = legendWrapper(container)!.querySelector('button')!;
    const row = item.parentElement!;
    expect(window.getComputedStyle(row).columnGap).toBe('12px');
    expect(window.getComputedStyle(row).rowGap).toBe('0px');
    expect(window.getComputedStyle(item).paddingLeft).toBe('0px');
    expect(window.getComputedStyle(item).paddingTop).toBe('4px');
  });

  it('shows square swatches that fade from the slice colour to its subtle step', async () => {
    const container = renderDonut();
    await waitFor(() => expect(legendText(container)).not.toBeNull());
    const swatches = legendWrapper(container)?.querySelectorAll(
      '[data-blade-legend-swatch="fade"]',
    );
    expect(swatches).toHaveLength(2);
    const stops = Array.from(swatches![0].querySelectorAll('stop'));
    expect(stops.map((stop) => stop.getAttribute('stop-opacity'))).toEqual(['1', '1']);
    expect(stops[0].getAttribute('stop-color')).not.toBe(stops[1].getAttribute('stop-color'));
  });
});

describe('border.style token', () => {
  it('holds the dashed and dotted patterns, in every theme', () => {
    expect(border.style).toEqual({ dashed: [5, 5], dotted: [2, 2] });
    expect(bladeTheme.border.style).toEqual(border.style);
    expect(bladeNeutralTheme.border.style).toEqual(border.style);
    expect(createTheme({ brandColor: '#83003D' }).theme.border.style).toEqual(border.style);
  });

  it('sets the dash of a dashed ChartLine and its legend swatch', async () => {
    const container = renderChart('line', {}, { strokeStyle: 'dashed' });
    await ready(container);
    const swatch = container.querySelector('[data-blade-legend-swatch="dashed"] line');
    expect(swatch?.getAttribute('stroke-dasharray')).toBe(border.style.dashed.join(' '));
  });
});
