import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react';
import { ChartXAxis, ChartYAxis, ChartCartesianGrid, ChartTooltip } from '..';
import { ChartLineWrapper, ChartLine } from '../../LineChart';
import { ChartBarWrapper, ChartBar } from '../../BarChart';
import { ChartAreaWrapper, ChartArea } from '../../AreaChart';
import {
  getAppIntervalXLabelLayout,
  getBarXLabelLayout,
  getVisibleXLabelIndexes,
  getXLabelAnchor,
  wrapXLabel,
} from '../xAxisLabels';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import { Box } from '~components/Box/Box';

let mockChartWidth = 800;
// 6.5px a character: about the 12px tick font. jsdom has no text layout.
const CHAR_WIDTH = 6.5;

jest.mock('recharts', () => {
  const OriginalModule = jest.requireActual('recharts');
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <OriginalModule.ResponsiveContainer width={mockChartWidth} height={300}>
        {children}
      </OriginalModule.ResponsiveContainer>
    ),
  };
});

jest.mock('../utils', () => ({
  ...jest.requireActual('../utils'),
  measureTextWidth: (text: string) => text.length * 6.5,
}));

const dailyData = (count: number): Array<{ day: string; amount: number }> =>
  Array.from({ length: count }, (_, index) => ({
    day: `${index + 1} Nov`,
    amount: 1000 + ((index * 37) % 11) * 100,
  }));

type Box1D = { text: string; lines: string[]; title?: string; left: number; right: number };

/** The drawn X labels, left to right, with the horizontal extent of all their lines. */
const drawnXLabels = (container: HTMLElement): Box1D[] =>
  Array.from(container.querySelectorAll('.recharts-xAxis-tick-labels g[transform]')).map((tick) => {
    const x = Number(/translate\(([-\d.]+)/.exec(tick.getAttribute('transform') ?? '')?.[1]);
    const texts = Array.from(tick.querySelectorAll('text'));
    const boxes = texts.map((text) => {
      const width = (text.textContent ?? '').length * CHAR_WIDTH;
      const anchor = text.getAttribute('text-anchor');
      const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;
      return { left, right: left + width };
    });
    const lines = texts.map((text) => text.textContent ?? '');
    return {
      text: lines.join(' '),
      lines,
      title: tick.querySelector('title')?.textContent ?? undefined,
      left: Math.min(...boxes.map((box) => box.left)),
      right: Math.max(...boxes.map((box) => box.right)),
    };
  });

const renderLine = (width: number, count: number): HTMLElement => {
  mockChartWidth = width;
  return renderWithTheme(
    <Box width={`${width}px`} height="300px">
      <ChartLineWrapper data={dailyData(count)}>
        <ChartCartesianGrid />
        <ChartXAxis dataKey="day" />
        <ChartYAxis />
        <ChartLine dataKey="amount" name="Amount" />
      </ChartLineWrapper>
    </Box>,
  ).container;
};

const expectNoOverlap = (labels: Box1D[], maxLines = 1): void => {
  labels.forEach((label, index) => {
    expect(label.lines.length).toBeLessThanOrEqual(maxLines);
    if (index > 0) expect(label.left - labels[index - 1].right).toBeGreaterThanOrEqual(8);
  });
};

describe('X label thinning', () => {
  describe.each([300, 360, 560, 800])('a line chart %spx wide', (width) => {
    it.each([10, 30])('shows %s daily labels with no overlap, one line each', async (count) => {
      const container = renderLine(width, count);
      await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
      const labels = drawnXLabels(container);

      expectNoOverlap(labels);
      // The first and the last label stay.
      expect(labels[0].text).toBe('1 Nov');
      expect(labels[labels.length - 1].text).toBe(`${count} Nov`);
      // Not thinned more than it must be: the next step down overlaps.
      expect(labels.length).toBeGreaterThan(1);
    });
  });

  it('shows 9 of 10 labels at 560px: the 9th meets the last, so it goes', async () => {
    const container = renderLine(560, 10);
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    const texts = drawnXLabels(container).map((label) => label.text);
    expect(texts).toHaveLength(9);
    expect(texts).not.toContain('9 Nov');
  });

  it('thins 30 labels at 300px', async () => {
    const container = renderLine(300, 30);
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    expect(drawnXLabels(container).length).toBeLessThan(30);
  });

  it('thins the labels of a bar chart, centred on each bar inside the chart', async () => {
    mockChartWidth = 300;
    const { container } = renderWithTheme(
      <Box width="300px" height="300px">
        <ChartBarWrapper data={dailyData(30)}>
          <ChartXAxis dataKey="day" />
          <ChartYAxis />
          <ChartBar dataKey="amount" name="Amount" />
        </ChartBarWrapper>
      </Box>,
    );
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    const labels = drawnXLabels(container);
    expect(labels.length).toBeLessThan(30);
    expectNoOverlap(labels);
    // The first label is wider than the room left of its bar: it starts at its tick.
    const anchors = Array.from(
      container.querySelectorAll('.recharts-xAxis-tick-labels g[transform] text'),
    ).map((text) => text.getAttribute('text-anchor'));
    expect(anchors[0]).toBe('start');
    anchors.slice(1, -1).forEach((anchor) => expect(anchor).toBe('middle'));
    expect(labels[0].left).toBeGreaterThanOrEqual(0);
    expect(labels[labels.length - 1].right).toBeLessThanOrEqual(300);
  });

  it('keeps an explicit interval', async () => {
    mockChartWidth = 800;
    const { container } = renderWithTheme(
      <Box width="800px" height="300px">
        <ChartLineWrapper data={dailyData(10)}>
          <ChartXAxis dataKey="day" interval={4} />
          <ChartYAxis />
          <ChartLine dataKey="amount" name="Amount" />
        </ChartLineWrapper>
      </Box>,
    );
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    expect(drawnXLabels(container).map((label) => label.text)).toEqual(['1 Nov', '6 Nov']);
  });
});

// The slash-web insight panel: the app's formatter shows every 5th label, counted from the last.
const everyFifthFromLast = (count: number) => (value: string, index: number): string =>
  (count - 1 - index) % 5 === 0 ? value : '';

describe("the app's own X label rules", () => {
  const renderWithFormatter = (
    xAxis: React.ReactElement,
    { width = 800, count = 30 }: { width?: number; count?: number } = {},
  ): HTMLElement => {
    mockChartWidth = width;
    return renderWithTheme(
      <Box width={`${width}px`} height="300px">
        <ChartLineWrapper data={dailyData(count)}>
          {xAxis}
          <ChartYAxis />
          <ChartLine dataKey="amount" name="Amount" />
        </ChartLineWrapper>
      </Box>,
    ).container;
  };
  // The full text of each shown label: a cut label holds it in its title.
  const shownTexts = (container: HTMLElement): string[] =>
    drawnXLabels(container)
      .map((label) => label.title ?? label.text)
      .filter(Boolean);

  it('shows each label the tickFormatter writes, when they fit', async () => {
    const container = renderWithFormatter(
      <ChartXAxis dataKey="day" tickFormatter={everyFifthFromLast(30)} />,
    );
    await waitFor(() => expect(shownTexts(container).length).toBeGreaterThan(0));
    expect(shownTexts(container)).toEqual([
      '5 Nov',
      '10 Nov',
      '15 Nov',
      '20 Nov',
      '25 Nov',
      '30 Nov',
    ]);
    // A blank label is not drawn at all.
    expect(drawnXLabels(container)).toHaveLength(6);
    expectNoOverlap(drawnXLabels(container));
  });

  it('thins only the labels the tickFormatter writes, and keeps the last', async () => {
    const container = renderWithFormatter(
      <ChartXAxis dataKey="day" tickFormatter={everyFifthFromLast(30)} />,
      { width: 200 },
    );
    await waitFor(() => expect(shownTexts(container).length).toBeGreaterThan(0));
    const texts = shownTexts(container);
    expect(texts.length).toBeGreaterThan(1);
    expect(texts.length).toBeLessThan(6);
    expect(texts[texts.length - 1]).toBe('30 Nov');
    texts.forEach((text) =>
      expect(['5 Nov', '10 Nov', '15 Nov', '20 Nov', '25 Nov', '30 Nov']).toContain(text),
    );
    expectNoOverlap(drawnXLabels(container));
  });

  it('measures the formatted label, not the raw value', async () => {
    // A long raw value, written short: each short label fits, so none is thinned.
    mockChartWidth = 560;
    const { container } = renderWithTheme(
      <Box width="560px" height="300px">
        <ChartLineWrapper
          data={dailyData(10).map((row) => ({ ...row, day: `${row.day} 2026, 00:00:00 IST` }))}
        >
          <ChartXAxis dataKey="day" tickFormatter={(value) => value.split(' 2026')[0]} />
          <ChartYAxis />
          <ChartLine dataKey="amount" name="Amount" />
        </ChartLineWrapper>
      </Box>,
    );
    await waitFor(() => expect(shownTexts(container).length).toBeGreaterThan(0));
    expect(shownTexts(container)).toHaveLength(9);
  });

  it('does not thin with an interval: the interval and the tickFormatter decide', async () => {
    const container = renderWithFormatter(
      <ChartXAxis dataKey="day" interval={0} tickFormatter={everyFifthFromLast(30)} />,
      { width: 200 },
    );
    await waitFor(() => expect(shownTexts(container).length).toBeGreaterThan(0));
    expect(shownTexts(container)).toEqual([
      '5 Nov',
      '10 Nov',
      '15 Nov',
      '20 Nov',
      '25 Nov',
      '30 Nov',
    ]);
  });
});

describe('X labels stay inside the chart', () => {
  // Long labels, as the slash-web insight panel bar chart: '30th November' is wider than a band.
  const longData = (count: number): Array<{ day: string; amount: number }> =>
    dailyData(count).map((row, index) => ({ ...row, day: `${index + 1}th November` }));

  const expectInside = (labels: Box1D[], width: number): void => {
    expect(labels.length).toBeGreaterThan(0);
    labels.forEach((label) => {
      expect(label.left).toBeGreaterThanOrEqual(0);
      expect(label.right).toBeLessThanOrEqual(width);
    });
  };

  describe.each([200, 360, 800])('at %spx', (width) => {
    it.each([3, 7, 30])('keeps %s bar labels inside, with no overlap', async (count) => {
      // On up to two lines: the long names wrap where the bands are narrow.
      mockChartWidth = width;
      const { container } = renderWithTheme(
        <Box width={`${width}px`} height="300px">
          <ChartBarWrapper data={longData(count)}>
            <ChartXAxis dataKey="day" />
            <ChartYAxis />
            <ChartBar dataKey="amount" name="Amount" />
          </ChartBarWrapper>
        </Box>,
      );
      await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
      const labels = drawnXLabels(container);
      expectInside(labels, width);
      expectNoOverlap(labels, 2);
    });

    it('keeps the bar labels inside with an interval', async () => {
      mockChartWidth = width;
      const { container } = renderWithTheme(
        <Box width={`${width}px`} height="300px">
          <ChartBarWrapper data={longData(30)}>
            <ChartXAxis dataKey="day" interval={0} tickFormatter={everyFifthFromLast(30)} />
            <ChartYAxis />
            <ChartBar dataKey="amount" name="Amount" />
          </ChartBarWrapper>
        </Box>,
      );
      await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
      const labels = drawnXLabels(container).filter((label) => label.text);
      expectInside(labels, width);
      // Where the labels meet, they wrap, and a cut label holds its full text in a title.
      const last = labels[labels.length - 1];
      expect(last.title ?? last.text).toBe('30th November');
    });

    it.each(['line', 'area'] as const)(
      'keeps the %s labels inside, with no overlap',
      async (kind) => {
        mockChartWidth = width;
        const Wrapper = kind === 'line' ? ChartLineWrapper : ChartAreaWrapper;
        const { container } = renderWithTheme(
          <Box width={`${width}px`} height="300px">
            <Wrapper data={longData(7)}>
              <ChartXAxis dataKey="day" />
              <ChartYAxis />
              {kind === 'line' ? (
                <ChartLine dataKey="amount" name="Amount" />
              ) : (
                <ChartArea dataKey="amount" name="Amount" />
              )}
            </Wrapper>
          </Box>,
        );
        await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
        const labels = drawnXLabels(container);
        expectInside(labels, width);
        expectNoOverlap(labels);
      },
    );
  });
});

describe('bar category labels wrap before they thin', () => {
  // The agent-evals per-task bars.
  const taskNames = [
    'refund-flow',
    'kyc-upload',
    'payout-retry',
    'invoice-parse',
    'webhook-debug',
    'settle-recon',
  ];
  const LONG_NAME = 'Payment Gateway Settlements Reconciliation Report';

  const renderBars = (
    width: number,
    names: string[],
    children: React.ReactNode = null,
  ): HTMLElement => {
    mockChartWidth = width;
    return renderWithTheme(
      <Box width={`${width}px`} height="300px">
        <ChartBarWrapper data={names.map((name, index) => ({ name, amount: 100 + index * 10 }))}>
          <ChartXAxis dataKey="name" />
          <ChartYAxis />
          {children}
          <ChartBar dataKey="amount" name="Amount" />
        </ChartBarWrapper>
      </Box>,
    ).container;
  };
  const ready = async (container: HTMLElement): Promise<Box1D[]> => {
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    return drawnXLabels(container);
  };
  const xAxisHeight = (container: HTMLElement): number => {
    const ticks = Array.from(
      container.querySelectorAll('.recharts-xAxis-tick-labels g[transform]'),
    );
    const tickY = Number(/,([-\d.]+)\)/.exec(ticks[0]?.getAttribute('transform') ?? '')?.[1]);
    const gridYs = Array.from(
      container.querySelectorAll('.recharts-cartesian-grid-horizontal line'),
    ).map((line) => Number(line.getAttribute('y1')));
    // The X labels hang from the base of the plot: the height is under it.
    return Number.isNaN(tickY) ? 0 : 300 - Math.max(tickY, ...gridYs);
  };

  it('shows all 6 task names on one line at 600px', async () => {
    // 6.5px a character: each name fits its 99px band.
    const labels = await ready(renderBars(600, taskNames));
    expect(labels.map((label) => label.text)).toEqual(taskNames);
    expectNoOverlap(labels);
  });

  it('wraps all 6 task names at 360px, and drops none', async () => {
    const container = renderBars(360, taskNames);
    const labels = await ready(container);
    // Each full name: in the lines, or in the title of a cut label.
    expect(labels.map((label) => label.title ?? label.lines.join(''))).toEqual(taskNames);
    expect(labels.every((label) => label.lines.length === 2)).toBe(true);
    expect(labels[1].lines).toEqual(['kyc-', 'upload']);
    expectNoOverlap(labels, 2);
    labels.forEach((label) => {
      expect(label.left).toBeGreaterThanOrEqual(0);
      expect(label.right).toBeLessThanOrEqual(360);
    });
  });

  it('wraps 10 dates at a space, with no cut, and takes the height of 2 lines', async () => {
    const dates = Array.from({ length: 10 }, (_, index) => `Nov ${index + 10}`);
    const wrapped = await ready(renderBars(440, dates));
    expect(wrapped.map((label) => label.lines)).toEqual(
      dates.map((date) => ['Nov', date.slice(4)]),
    );
    wrapped.forEach((label) => expect(label.title).toBeUndefined());

    // One line at a width where each date fits: the X axis is one line high.
    const oneLineContainer = renderBars(800, dates);
    const oneLine = await ready(oneLineContainer);
    expect(oneLine.every((label) => label.lines.length === 1)).toBe(true);
    const twoLineContainer = renderBars(440, dates);
    await ready(twoLineContainer);
    // lineHeights.75: 17px more.
    expect(xAxisHeight(twoLineContainer) - xAxisHeight(oneLineContainer)).toBe(17);
  });

  it('thins 30 daily bars at 360px on one line, as before', async () => {
    mockChartWidth = 360;
    const { container } = renderWithTheme(
      <Box width="360px" height="300px">
        <ChartBarWrapper data={dailyData(30)}>
          <ChartXAxis dataKey="day" />
          <ChartYAxis />
          <ChartBar dataKey="amount" name="Amount" />
        </ChartBarWrapper>
      </Box>,
    );
    const labels = await ready(container);
    expect(labels.length).toBeLessThan(30);
    expect(labels[labels.length - 1].text).toBe('30 Nov');
    expectNoOverlap(labels);
  });

  it('cuts the second line of a very long name, with the full name in a title and the tooltip', async () => {
    const container = renderBars(360, ['UPI', LONG_NAME, 'Cards'], <ChartTooltip />);
    const labels = await ready(container);
    const long = labels[1];
    expect(long.lines).toHaveLength(2);
    expect(long.lines[0]).toBe('Payment Gateway');
    expect(long.lines[1].endsWith('…')).toBe(true);
    expect(long.title).toBe(LONG_NAME);
    expect(labels[0].title).toBeUndefined();

    // jsdom has no layout: give the chart its box, so recharts can find the hovered bar.
    const wrapper = container.querySelector<HTMLElement>('.recharts-wrapper');
    if (!wrapper) throw new Error('Expected the recharts wrapper.');
    wrapper.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        right: 360,
        bottom: 300,
        width: 360,
        height: 300,
      } as DOMRect);
    Object.defineProperty(wrapper, 'offsetWidth', { value: 360 });
    Object.defineProperty(wrapper, 'offsetHeight', { value: 300 });
    fireEvent.mouseMove(wrapper, { clientX: 180, clientY: 100 });
    await waitFor(() =>
      expect(container.querySelector('.recharts-tooltip-wrapper')?.textContent).toContain(
        LONG_NAME,
      ),
    );
  });

  it.each(['line', 'area'] as const)('keeps each %s label on one line', async (kind) => {
    mockChartWidth = 360;
    const Wrapper = kind === 'line' ? ChartLineWrapper : ChartAreaWrapper;
    const { container } = renderWithTheme(
      <Box width="360px" height="300px">
        <Wrapper data={taskNames.map((name, index) => ({ name, amount: 100 + index }))}>
          <ChartXAxis dataKey="name" />
          <ChartYAxis />
          {kind === 'line' ? (
            <ChartLine dataKey="amount" name="Amount" />
          ) : (
            <ChartArea dataKey="amount" name="Amount" />
          )}
        </Wrapper>
      </Box>,
    );
    const labels = await ready(container);
    expect(labels.length).toBeLessThan(6);
    expectNoOverlap(labels);
  });
});

describe("labels that meet with the app's own interval wrap", () => {
  /** True when each line ends at a break point of the full text, or with an ellipsis. */
  const endsAtBreaks = ({ lines, title, text }: Box1D): boolean => {
    const full = (title ?? text).replace(/\s/g, ' ');
    let rest = full;
    return lines.every((line) => {
      if (line.endsWith('…')) return true;
      if (!rest.startsWith(line.replace(/\s/g, ' '))) return false;
      rest = rest.slice(line.length);
      return rest === '' || /^\s/.test(rest) || /[-_/]$/.test(line)
        ? ((rest = rest.trimStart()), true)
        : false;
    });
  };

  it.each([600, 360])(
    'breaks the slash-web bar labels only at a word break at %spx',
    async (width) => {
      mockChartWidth = width;
      const data = Array.from({ length: 12 }, (_, index) => ({
        day: `${index + 19}th November`,
        amount: 100 + index,
      }));
      const { container } = renderWithTheme(
        <Box width={`${width}px`} height="300px">
          <ChartBarWrapper data={data}>
            <ChartXAxis
              dataKey="day"
              interval={0}
              // As the app writes them: no-break spaces, and every other label blank.
              tickFormatter={(value: string, index: number) =>
                (11 - index) % 2 === 0 ? value.replace(/ /g, '\u00a0') : ''
              }
            />
            <ChartYAxis />
            <ChartBar dataKey="amount" name="Amount" />
          </ChartBarWrapper>
        </Box>,
      );
      await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
      const labels = drawnXLabels(container).filter((label) => label.text);
      expect(labels).toHaveLength(6);
      labels.forEach((label) => {
        expect(label.lines).toHaveLength(2);
        expect(label.lines[0]).toMatch(/^\d+th$/);
        expect(endsAtBreaks(label)).toBe(true);
      });
      expectNoOverlap(labels, 2);
      expect(labels[labels.length - 1].right).toBeLessThanOrEqual(width);
    },
  );

  it('wraps the slash-web bar labels, with every other label blank, at 600px', async () => {
    mockChartWidth = 600;
    const data = Array.from({ length: 12 }, (_, index) => ({
      day: `${index + 19}th November`,
      amount: 100 + index,
    }));
    const { container } = renderWithTheme(
      <Box width="600px" height="300px">
        <ChartBarWrapper data={data}>
          <ChartXAxis
            dataKey="day"
            interval={0}
            tickFormatter={(value: string, index: number) => ((11 - index) % 2 === 0 ? value : '')}
          />
          <ChartYAxis />
          <ChartBar dataKey="amount" name="Amount" />
        </ChartBarWrapper>
      </Box>,
    );
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    const labels = drawnXLabels(container).filter((label) => label.text);
    expect(labels.map((label) => label.text)).toEqual(
      [20, 22, 24, 26, 28, 30].map((day) => `${day}th November`),
    );
    labels.forEach((label) => expect(label.lines).toEqual([label.lines[0], 'November']));
    expectNoOverlap(labels, 2);
    const last = labels[labels.length - 1];
    expect(last.right).toBeLessThanOrEqual(600);
    expect(last.left - labels[labels.length - 2].right).toBeGreaterThanOrEqual(8);
  });

  it('wraps the ads-manager hourly labels at 1000px', async () => {
    mockChartWidth = 1000;
    const data = Array.from({ length: 72 }, (_, hour) => ({
      time: `0${Math.floor(hour / 24) + 1} Nov ${String(hour % 24).padStart(2, '0')}:00`,
      amount: 100 + hour,
    }));
    const { container } = renderWithTheme(
      <Box width="1000px" height="300px">
        <ChartLineWrapper data={data}>
          <ChartXAxis dataKey="time" interval={5} />
          <ChartYAxis />
          <ChartLine dataKey="amount" name="Amount" />
        </ChartLineWrapper>
      </Box>,
    );
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    const labels = drawnXLabels(container);
    expect(labels).toHaveLength(12);
    expect(labels[0].lines).toEqual(['01 Nov', '00:00']);
    expect(labels[1].lines).toEqual(['01 Nov', '06:00']);
    labels.forEach((label) => expect(label.lines).toHaveLength(2));
    expectNoOverlap(labels, 2);
  });

  it('keeps labels on one line when they fit with the app interval', async () => {
    mockChartWidth = 800;
    const { container } = renderWithTheme(
      <Box width="800px" height="300px">
        <ChartLineWrapper data={dailyData(10)}>
          <ChartXAxis dataKey="day" interval={1} />
          <ChartYAxis />
          <ChartLine dataKey="amount" name="Amount" />
        </ChartLineWrapper>
      </Box>,
    );
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    const labels = drawnXLabels(container);
    expect(labels.map((label) => label.text)).toEqual([
      '1 Nov',
      '3 Nov',
      '5 Nov',
      '7 Nov',
      '9 Nov',
    ]);
    expectNoOverlap(labels);
  });

  describe('getAppIntervalXLabelLayout', () => {
    const measure = (text: string): number => text.length * 10;
    const base = { measure, minGap: 8, isBand: false, isEdgeAnchored: false };

    it('gives nothing when the shown labels fit on one line', () => {
      expect(
        getAppIntervalXLabelLayout({
          ...base,
          texts: ['ab cd', 'ef gh', 'ij kl'],
          interval: 0,
          plotWidth: 200,
        }),
      ).toBeUndefined();
    });

    it('gives a blank label its room: the labels around it do not wrap', () => {
      // 100px between the shown labels, as 'ab cd' and 'ij kl' are 50px wide.
      expect(
        getAppIntervalXLabelLayout({
          ...base,
          texts: ['ab cd', '', 'ij kl'],
          interval: 0,
          plotWidth: 100,
        }),
      ).toBeUndefined();
    });

    it('wraps each shown label to its narrowest form when two meet', () => {
      const layout = getAppIntervalXLabelLayout({
        ...base,
        texts: ['ab cdef', 'xx', 'gh ijkl', 'yy', 'mn opqr'],
        interval: 1,
        plotWidth: 120,
      });
      expect(layout?.[0].lines).toEqual(['ab', 'cdef']);
      expect(layout?.[2].lines).toEqual(['gh', 'ijkl']);
      expect(layout?.[1].lines).toEqual(['xx']);
    });

    it('cuts a label to half the space to its neighbour when the narrow form still meets', () => {
      // 60px between shown labels: each label gets (60 - 8) / 2 = 26px a side, 52px centred.
      const layout = getAppIntervalXLabelLayout({
        ...base,
        texts: ['abcdefgh ijklmnop', 'abcdefgh ijklmnop', 'abcdefgh ijklmnop'],
        interval: 0,
        plotWidth: 120,
        chartLeft: -100,
        chartRight: 220,
      });
      // Neither line fits 52px: it breaks at the space and cuts each line.
      expect(layout?.[1]).toEqual({ lines: ['abcd…', 'ijkl…'], isCut: true });
    });
  });
});

describe('wrapXLabel', () => {
  const measure = (text: string): number => text.length * 10;

  it('keeps a label that fits on one line', () => {
    expect(wrapXLabel({ text: 'Cards', maxWidth: 50, measure })).toEqual({
      lines: ['Cards'],
      isCut: false,
    });
  });

  it('breaks at the break with the narrowest wider line, a space before a mark', () => {
    expect(wrapXLabel({ text: 'Net banking UPI', maxWidth: 110, measure }).lines).toEqual([
      'Net banking',
      'UPI',
    ]);
    expect(wrapXLabel({ text: 'kyc-upload', maxWidth: 60, measure }).lines).toEqual([
      'kyc-',
      'upload',
    ]);
    expect(wrapXLabel({ text: 'a_b/cdefg', maxWidth: 50, measure }).lines).toEqual([
      'a_b/',
      'cdefg',
    ]);
    // A space wins over a dash.
    expect(wrapXLabel({ text: 'pre-auth flow', maxWidth: 90, measure }).lines).toEqual([
      'pre-auth',
      'flow',
    ]);
  });

  it('keeps a mark at the end of line 1, and cuts a line that does not fit', () => {
    expect(wrapXLabel({ text: 'invoice-parse', maxWidth: 80, measure }).lines).toEqual([
      'invoice-',
      'parse',
    ]);
    // 'invoice-' does not fit 70px: it is cut, not split inside the word.
    expect(wrapXLabel({ text: 'invoice-parse', maxWidth: 70, measure })).toEqual({
      lines: ['invoic…', 'parse'],
      isCut: true,
    });
  });

  it.each([' ', '\u00a0'])('never splits "20th November" inside a word (space %j)', (space) => {
    const text = `20th${space}November`;
    // 130px wide. With 85px of room, both lines fit.
    expect(wrapXLabel({ text, maxWidth: 85, measure })).toEqual({
      lines: ['20th', 'November'],
      isCut: false,
    });
    // With 60px of room, "November" is cut.
    expect(wrapXLabel({ text, maxWidth: 60, measure })).toEqual({
      lines: ['20th', 'Novem…'],
      isCut: true,
    });
  });

  it('breaks between two characters only with no break point', () => {
    expect(wrapXLabel({ text: 'abcdefgh', maxWidth: 50, measure })).toEqual({
      lines: ['abcde', 'fgh'],
      isCut: false,
    });
    expect(wrapXLabel({ text: 'invoiceparse', maxWidth: 70, measure })).toEqual({
      lines: ['invoice', 'parse'],
      isCut: false,
    });
    // A mark at the end is no break point. Line 2 still never starts with it.
    expect(wrapXLabel({ text: 'abcdefg-', maxWidth: 70, measure }).lines).toEqual(['abcdef', 'g-']);
  });

  it('ends a second line that is too wide with an ellipsis', () => {
    expect(wrapXLabel({ text: 'Payment Gateway Settlements', maxWidth: 80, measure })).toEqual({
      lines: ['Payment', 'Gateway…'],
      isCut: true,
    });
  });
});

describe('wrapXLabel with an emoji', () => {
  const measure = (part: string): number => part.length * 6.5;

  it('breaks at the space, with the emoji whole on its line', () => {
    expect(wrapXLabel({ text: '🚀 Launch day', maxWidth: 60, measure }).lines).toEqual([
      '🚀 Launch',
      'day',
    ]);
  });

  it('keeps a mark at the end of line 1 after an emoji', () => {
    expect(wrapXLabel({ text: '🚀-payout-retry', maxWidth: 60, measure }).lines[0]).toMatch(/-$/);
  });
});

describe('getBarXLabelLayout', () => {
  const measure = (text: string): number => text.length * 10;
  const base = { measure, minGap: 8 };

  it('shows each label on one line when all fit', () => {
    expect(getBarXLabelLayout({ ...base, texts: ['A', 'B', 'C'], plotWidth: 300 })).toEqual({
      visibleLabelIndexes: [0, 1, 2],
    });
  });

  it('wraps each label when one does not fit and the bands are wide enough', () => {
    // 3 bands of 60px: 52px for a line. 'abcd…' is 50px.
    const layout = getBarXLabelLayout({
      ...base,
      texts: ['UPI', 'Net bank', 'Cards'],
      plotWidth: 180,
    });
    expect(layout.visibleLabelIndexes).toEqual([0, 1, 2]);
    expect(layout.wrappedLabels?.map(({ lines }) => lines)).toEqual([
      ['UPI'],
      ['Net', 'bank'],
      ['Cards'],
    ]);
  });

  it('thins on one line when a band cannot hold 4 characters and an ellipsis', () => {
    const layout = getBarXLabelLayout({
      ...base,
      texts: Array.from({ length: 10 }, (_, index) => `Day ${index + 1}`),
      plotWidth: 500,
    });
    expect(layout.wrappedLabels).toBeUndefined();
    expect(layout.visibleLabelIndexes.length).toBeLessThan(10);
  });

  it('keeps a blank label blank', () => {
    const layout = getBarXLabelLayout({
      ...base,
      texts: ['UPI', '', 'Net bank'],
      plotWidth: 180,
    });
    expect(layout.visibleLabelIndexes).toEqual([0, 2]);
  });
});

describe('getXLabelAnchor', () => {
  const base = { width: 40, isFirst: false, isLast: false, chartLeft: 0, chartRight: 200 };

  it('starts the first and ends the last label of a line or area chart', () => {
    expect(getXLabelAnchor({ ...base, x: 0, isFirst: true, isEdgeAnchored: true })).toBe('start');
    expect(getXLabelAnchor({ ...base, x: 200, isLast: true, isEdgeAnchored: true })).toBe('end');
  });

  it('centres a label with room on both sides', () => {
    expect(getXLabelAnchor({ ...base, x: 20, isFirst: true, isEdgeAnchored: false })).toBe(
      'middle',
    );
    expect(getXLabelAnchor({ ...base, x: 100, isEdgeAnchored: true })).toBe('middle');
  });

  it('aligns a label inward when a centred label would pass an edge of the chart', () => {
    expect(getXLabelAnchor({ ...base, x: 19, isFirst: true, isEdgeAnchored: false })).toBe('start');
    expect(getXLabelAnchor({ ...base, x: 181, isLast: true, isEdgeAnchored: false })).toBe('end');
  });

  it('centres each label with no chart edges', () => {
    expect(
      getXLabelAnchor({ x: 0, width: 40, isFirst: true, isLast: false, isEdgeAnchored: false }),
    ).toBe('middle');
  });
});

describe('getVisibleXLabelIndexes', () => {
  const widths = (count: number, width = 40): number[] => Array(count).fill(width);

  it('shows every label that fits', () => {
    expect(
      getVisibleXLabelIndexes({
        widths: widths(5),
        plotWidth: 400,
        minGap: 8,
        isBand: false,
        isEdgeAnchored: true,
      }),
    ).toEqual([0, 1, 2, 3, 4]);
  });

  it('keeps the first and the last label, and drops the one that meets the last', () => {
    // 11 labels over 200px: a step of 20px. Every 3rd label (60px) fits. 9 meets the last, 10.
    expect(
      getVisibleXLabelIndexes({
        widths: widths(11),
        plotWidth: 200,
        minGap: 8,
        isBand: false,
        isEdgeAnchored: false,
      }),
    ).toEqual([0, 3, 6, 10]);
  });

  it('shows the first label only when no two fit', () => {
    expect(
      getVisibleXLabelIndexes({
        widths: widths(3, 100),
        plotWidth: 120,
        minGap: 8,
        isBand: true,
        isEdgeAnchored: false,
      }),
    ).toEqual([0]);
  });

  it('never shows a blank label, and thins the others among themselves', () => {
    // The app writes every 5th label from the last. Each fits: none is thinned.
    const appWidths = Array.from({ length: 30 }, (_, index) => ((29 - index) % 5 === 0 ? 60 : 0));
    const base = { plotWidth: 600, minGap: 8, isBand: false, isEdgeAnchored: true };
    expect(getVisibleXLabelIndexes({ ...base, widths: appWidths })).toEqual([4, 9, 14, 19, 24, 29]);
    // Half the width: every 2nd label of the app's labels, and the last.
    expect(getVisibleXLabelIndexes({ ...base, plotWidth: 300, widths: appWidths })).toEqual([
      4,
      14,
      29,
    ]);
    expect(getVisibleXLabelIndexes({ ...base, widths: [0, 0, 0] })).toEqual([]);
    expect(getVisibleXLabelIndexes({ ...base, widths: [0, 40, 0] })).toEqual([1]);
  });

  it('uses the inward reach of a bar label at an edge of the chart', () => {
    // 4 bands of 50px: ticks at 25, 75, 125 and 175. The last label is 60px wide.
    const base = { plotWidth: 200, minGap: 8, isBand: true, isEdgeAnchored: false };
    const widths = [20, 20, 20, 60];
    // With no chart edges, it is centred: 125 + 10 + 8 <= 175 - 30.
    expect(getVisibleXLabelIndexes({ ...base, widths })).toEqual([0, 1, 2, 3]);
    // Centred, it passes the chart edge at 200. It ends at its tick, reaches 60px to the left,
    // and meets label 2. So label 2 goes.
    expect(getVisibleXLabelIndexes({ ...base, widths, chartLeft: 0, chartRight: 200 })).toEqual([
      0,
      1,
      3,
    ]);
  });

  it('returns nothing for no labels and the one label for one', () => {
    const base = { plotWidth: 100, minGap: 8, isBand: false, isEdgeAnchored: true };
    expect(getVisibleXLabelIndexes({ ...base, widths: [] })).toEqual([]);
    expect(getVisibleXLabelIndexes({ ...base, widths: [40] })).toEqual([0]);
  });
});

describe('secondary X labels', () => {
  const LONG_SECONDARY = 'Settlement batch reconciliation';

  it('cuts a long secondary label of a bar chart to its band, with the full text in a title', async () => {
    mockChartWidth = 360;
    const data = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => ({
      day,
      note: LONG_SECONDARY,
      amount: 100 + index * 10,
    }));
    const { container } = renderWithTheme(
      <Box width="360px" height="300px">
        <ChartBarWrapper data={data}>
          <ChartXAxis dataKey="day" secondaryDataKey="note" />
          <ChartYAxis />
          <ChartBar dataKey="amount" name="Amount" />
        </ChartBarWrapper>
      </Box>,
    );
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    const labels = drawnXLabels(container);
    expect(labels).toHaveLength(6);
    labels.forEach((label) => {
      expect(label.lines[0]).not.toContain('…');
      expect(label.lines[label.lines.length - 1]).toMatch(/…$/);
      expect(label.title).toBe(`${label.lines[0]} ${LONG_SECONDARY}`);
    });
    // Two lines each: the label and its secondary label.
    expectNoOverlap(labels, 2);
  });

  it('thins the labels of a line chart by the wider of the two labels', async () => {
    mockChartWidth = 560;
    const data = dailyData(10).map((row) => ({ ...row, note: LONG_SECONDARY }));
    const { container } = renderWithTheme(
      <Box width="560px" height="300px">
        <ChartLineWrapper data={data}>
          <ChartXAxis dataKey="day" secondaryDataKey="note" />
          <ChartYAxis />
          <ChartLine dataKey="amount" name="Amount" />
        </ChartLineWrapper>
      </Box>,
    );
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    const labels = drawnXLabels(container);
    // The short day labels alone fit 9 of 10. The long secondary labels thin them more.
    expect(labels.length).toBeLessThan(9);
    // Two lines each: the label and its secondary label.
    expectNoOverlap(labels, 2);
  });
});

describe('a nested X dataKey', () => {
  it('reads `meta.date` as recharts does, so the labels show', async () => {
    mockChartWidth = 800;
    const data = dailyData(6).map(({ day, amount }) => ({ meta: { day }, amount }));
    const { container } = renderWithTheme(
      <Box width="800px" height="300px">
        <ChartLineWrapper data={data}>
          <ChartXAxis dataKey="meta.day" />
          <ChartYAxis />
          <ChartLine dataKey="amount" name="Amount" />
        </ChartLineWrapper>
      </Box>,
    );
    await waitFor(() => expect(drawnXLabels(container).length).toBeGreaterThan(0));
    expect(drawnXLabels(container).map((label) => label.text)).toEqual(
      data.map((row) => row.meta.day),
    );
  });
});
