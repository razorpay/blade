import React from 'react';
import { GenUIProvider } from '../GenUIProvider';
import { GenUISchemaRenderer } from '../GenUISchemaRenderer';
import type { GenUIComponent } from '../GenUIComponents';
import { render } from '@testing-library/react';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

type Node = Record<string, unknown>;

/** One row as it streams: each string cut short, each number with fewer digits, then whole. */
const rowSteps = (row: Node): Node[] => {
  const steps: Node[] = [{}];
  const partial: Node = {};
  for (const [key, value] of Object.entries(row)) {
    if (typeof value === 'string' && value.length > 1) {
      steps.push({ ...partial, [key]: value.slice(0, Math.ceil(value.length / 2)) });
    }
    if (typeof value === 'number' && value >= 10) {
      steps.push({ ...partial, [key]: Math.floor(value / 10) });
    }
    partial[key] = value;
    steps.push({ ...partial });
  }
  return steps;
};

/** One field as it streams: a string cut short, an empty format, a format type cut short. */
const fieldSteps = (key: string, value: unknown): unknown[] => {
  if (typeof value === 'string' && value.length > 1) {
    return [value.slice(0, Math.ceil(value.length / 2))];
  }
  if (key === 'valueFormatter' && value && typeof value === 'object') {
    const type = String((value as Node).type);
    return [{}, { type: type.slice(0, 3) }];
  }
  if (key === 'data' && Array.isArray(value)) {
    const rows = value as Node[];
    return [
      [],
      ...rows.flatMap((row, i) => rowSteps(row).map((partial) => [...rows.slice(0, i), partial])),
    ];
  }
  return [];
};

/**
 * The CHART node as a streaming JSON parser gives it, one step at a time: fields arrive one by
 * one, strings arrive cut short, rows arrive empty, then with their x value, then with numbers.
 */
const streamSteps = (final: Node): Node[] => {
  const steps: Node[] = [];
  const node: Node = { component: 'CHART' };
  steps.push({ ...node });
  for (const [key, value] of Object.entries(final)) {
    for (const partial of fieldSteps(key, value)) {
      steps.push({ ...node, [key]: partial });
    }
    node[key] = value;
    steps.push({ ...node });
  }
  return steps;
};

const day = (i: number): string => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10);

const series = (count: number): Node[] =>
  Array.from({ length: count }, (_, i) => ({
    date: day(i),
    Collected: 120000 + i * 1500,
    Refunded: 4000 + i * 90,
  }));

const slices = (count: number): Node[] =>
  ['Cards', 'UPI', 'Netbanking', 'Wallets', 'EMI', 'Pay Later'].slice(0, count).map((name, i) => ({
    method: name,
    share: 40 - i * 5,
  }));

const FINAL_NODES: Array<[string, Node]> = [
  [
    'line',
    {
      chartType: 'line',
      title: 'Collections',
      xAxis: 'date',
      valueFormatter: { type: 'currency', currency: 'INR' },
      data: series(4),
    },
  ],
  [
    'bar',
    {
      chartType: 'bar',
      title: 'Collections',
      xAxis: 'date',
      valueFormatter: { type: 'count' },
      data: series(3),
    },
  ],
  [
    'area',
    {
      chartType: 'area',
      xAxis: 'date',
      valueFormatter: { type: 'percent' },
      data: series(3),
    },
  ],
  [
    'pie',
    {
      chartType: 'pie',
      title: 'Methods',
      xAxis: 'method',
      valueFormatter: { type: 'percent' },
      data: slices(3),
    },
  ],
  [
    'pie as a bar list',
    {
      chartType: 'pie',
      xAxis: 'method',
      valueFormatter: { type: 'percent' },
      data: slices(6),
    },
  ],
  [
    'tiny line',
    {
      chartType: 'line',
      variant: 'tiny',
      xAxis: 'date',
      valueFormatter: { type: 'currency' },
      data: series(3),
    },
  ],
  [
    'bar, chart type last',
    {
      xAxis: 'date',
      valueFormatter: { type: 'count' },
      data: series(2),
      chartType: 'bar',
    },
  ],
  [
    'line, data first',
    {
      data: series(3),
      xAxis: 'date',
      chartType: 'line',
      valueFormatter: { type: 'string', suffix: ' ms' },
    },
  ],
];

const renderNode = (node: Node, isAnimating: boolean): JSX.Element => (
  <BladeProvider themeTokens={bladeTheme}>
    <GenUIProvider>
      <GenUISchemaRenderer
        components={[({ variant: 'full', ...node } as unknown) as GenUIComponent]}
        isAnimating={isAnimating}
      />
    </GenUIProvider>
  </BladeProvider>
);

/** True when the step has all the chart needs to draw. */
const canPlot = (node: Node): boolean => {
  const { chartType, xAxis, valueFormatter, data } = node as {
    chartType?: string;
    xAxis?: string;
    valueFormatter?: { type?: string };
    data?: Node[];
  };
  const isKnownType = ['line', 'bar', 'area', 'pie'].includes(chartType ?? '');
  const hasRow =
    Array.isArray(data) &&
    data.some(
      (row) =>
        xAxis !== undefined &&
        Boolean(row[xAxis]) &&
        Object.keys(row).some((key) => key !== xAxis && typeof row[key] === 'number'),
    );
  return isKnownType && Boolean(xAxis) && Boolean(valueFormatter?.type) && hasRow;
};

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('<GenUI /> CHART while the answer streams', () => {
  it.each(FINAL_NODES)(
    '%s: each partial node draws a skeleton or the chart, never an error',
    (_, final) => {
      const steps = streamSteps(final);
      const { rerender, queryByTestId, queryByText } = render(renderNode(steps[0], true));
      for (const step of steps) {
        rerender(renderNode(step, true));
        // No error fallback, and no "No data" text while the answer streams.
        expect(queryByText(/something went wrong/i)).toBeNull();
        expect(queryByTestId('genui-chart-empty')).toBeNull();
        if (!canPlot(step)) {
          expect(queryByTestId('genui-chart-skeleton')).not.toBeNull();
        }
      }
      // The stream ends: the chart draws, with no skeleton left.
      rerender(renderNode(final, false));
      expect(queryByTestId('genui-chart-skeleton')).toBeNull();
      expect(queryByTestId('genui-chart-empty')).toBeNull();
      expect(console.error).not.toHaveBeenCalled();
    },
  );

  it('shows "No data to show" for a finished node with no data field', () => {
    const node = {
      component: 'CHART',
      chartType: 'line',
      xAxis: 'date',
      valueFormatter: { type: 'count' },
    };
    const { rerender, queryByTestId } = render(renderNode(node, true));
    expect(queryByTestId('genui-chart-skeleton')).not.toBeNull();
    rerender(renderNode(node, false));
    expect(queryByTestId('genui-chart-skeleton')).toBeNull();
    expect(queryByTestId('genui-chart-empty')).not.toBeNull();
  });

  it('shows "No data to show" for a chart type it does not draw, once the stream ends', () => {
    const node = {
      component: 'CHART',
      chartType: 'scatter',
      xAxis: 'date',
      valueFormatter: { type: 'count' },
      data: series(3),
    };
    const { rerender, queryByTestId } = render(renderNode(node, true));
    // While the answer streams, "scatter" may still be a type cut short: the skeleton shows.
    expect(queryByTestId('genui-chart-skeleton')).not.toBeNull();
    rerender(renderNode(node, false));
    expect(queryByTestId('genui-chart-skeleton')).toBeNull();
    expect(queryByTestId('genui-chart-empty')).not.toBeNull();
  });

  it('shows "No data to show" once the stream ends with no rows to plot', () => {
    const node = {
      component: 'CHART',
      chartType: 'line',
      xAxis: 'date',
      valueFormatter: { type: 'count' },
      data: [],
    };
    const { rerender, queryByTestId } = render(renderNode(node, true));
    expect(queryByTestId('genui-chart-skeleton')).not.toBeNull();
    rerender(renderNode(node, false));
    expect(queryByTestId('genui-chart-empty')).not.toBeNull();
  });
});
