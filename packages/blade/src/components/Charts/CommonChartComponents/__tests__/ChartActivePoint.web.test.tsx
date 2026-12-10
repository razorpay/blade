import React from 'react';
import { fireEvent, waitFor, act, render } from '@testing-library/react';
import { ChartXAxis, ChartYAxis, ChartTooltip } from '..';
import { ChartLineWrapper, ChartLine } from '../../LineChart';
import { ChartAreaWrapper, ChartArea } from '../../AreaChart';
import { ChartBarWrapper, ChartBar } from '../../BarChart';
import { ChartDonutWrapper, ChartDonut } from '../../DonutChart';
import { createActivePointBuilder, useActivePointChange } from '../activePoint';
import type { ChartActivePoint } from '../types';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import getIn from '~utils/lodashButBetter/get';
import { bladeTheme } from '~tokens/theme';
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
  { day: '1 Nov', upi: 412300, cards: 214500 },
  { day: '2 Nov', upi: 468900, cards: 236800 },
  { day: '3 Nov', upi: 451200, cards: 228900 },
];
const INR = { type: 'currency' } as const;

describe('createActivePointBuilder', () => {
  const series = [
    {
      dataKey: 'upi',
      name: 'UPI',
      color: '#00f',
      colorToken: 'data.background.categorical.blue.moderate' as const,
    },
    {
      dataKey: 'cards',
      name: 'Cards',
      color: '#0a0',
      colorToken: 'data.background.categorical.green.moderate' as const,
    },
  ];

  it('writes the values with valueFormat and the label raw', () => {
    const build = createActivePointBuilder({
      data,
      children: [<ChartXAxis key="x" dataKey="day" />],
      series,
      valueFormat: INR,
    });
    expect(build(1)).toEqual({
      index: 1,
      label: '2 Nov',
      formattedLabel: '2 Nov',
      items: [
        {
          dataKey: 'upi',
          name: 'UPI',
          value: 468900,
          formattedValue: '₹4,68,900.00',
          color: 'data.background.categorical.blue.moderate',
        },
        {
          dataKey: 'cards',
          name: 'Cards',
          value: 236800,
          formattedValue: '₹2,36,800.00',
          color: 'data.background.categorical.green.moderate',
        },
      ],
    });
    expect(build(9)).toBeNull();
  });

  it('takes the tooltip formatters over valueFormat and the axis tickFormatter', () => {
    const build = createActivePointBuilder({
      data,
      children: [
        <ChartXAxis key="x" dataKey="day" tickFormatter={(value) => `Day ${value}`} />,
        <ChartTooltip
          key="t"
          formatter={(value: unknown) => [`${Number(value) / 1000}K`, 'ignored']}
          labelFormatter={(label: unknown) => `On ${String(label)}`}
        />,
      ],
      series,
      valueFormat: INR,
    });
    const point = build(0);
    expect(point?.formattedLabel).toBe('On 1 Nov');
    expect(point?.items[0].formattedValue).toBe('412.3K');
  });

  it('reads the tooltip and the label axis inside a fragment', () => {
    const build = createActivePointBuilder({
      data,
      children: [
        <React.Fragment key="f">
          <ChartXAxis dataKey="day" tickFormatter={(value) => `Day ${value}`} />
          <ChartTooltip formatter={(value: unknown) => [`${Number(value) / 1000}K`, 'ignored']} />
        </React.Fragment>,
      ],
      series,
    });
    const point = build(0);
    expect(point?.formattedLabel).toBe('Day 1 Nov');
    expect(point?.items[0].formattedValue).toBe('412.3K');
  });

  it('reads a nested label and series key, as recharts does', () => {
    const nested = data.map(({ day, upi }) => ({ meta: { day }, totals: { upi } }));
    const build = createActivePointBuilder({
      data: nested,
      children: [<ChartXAxis key="x" dataKey="meta.day" />],
      series: [{ ...series[0], dataKey: 'totals.upi' }],
    });
    const point = build(1);
    expect(point?.label).toBe('2 Nov');
    expect(point?.items[0].value).toBe(468900);
  });

  it('falls back when a formatter throws, so the chart still draws', () => {
    const build = createActivePointBuilder({
      data,
      children: [
        <ChartXAxis key="x" dataKey="day" />,
        <ChartTooltip
          key="t"
          formatter={() => {
            throw new Error('bad row');
          }}
          labelFormatter={() => {
            throw new Error('bad label');
          }}
        />,
      ],
      series,
      valueFormat: INR,
    });
    const point = build(0);
    expect(point?.formattedLabel).toBe('1 Nov');
    expect(point?.items[0].formattedValue).toBe('₹4,12,300.00');
  });

  it('takes the axis tickFormatter when the tooltip has no labelFormatter', () => {
    const build = createActivePointBuilder({
      data,
      children: [<ChartXAxis key="x" dataKey="day" tickFormatter={(value) => `Day ${value}`} />],
      series,
    });
    expect(build(2)?.formattedLabel).toBe('Day 3 Nov');
    expect(build(2)?.items[1].formattedValue).toBe('228900');
  });

  it('gives the formatters the row payload, as recharts does', () => {
    // recharts types the item and the payload loosely. Read them as the rows they hold.
    const formatter = jest.fn(
      (_value: unknown, _name: unknown, item: unknown, _index: unknown, _payload: unknown) =>
        `on ${(item as { payload: { day: string } }).payload.day}`,
    );
    const labelFormatter = jest.fn(
      (_label: unknown, payload: unknown) =>
        `UPI ${(payload as Array<{ payload: { upi: number } }>)[0].payload.upi}`,
    );
    const build = createActivePointBuilder({
      data,
      children: [
        <ChartXAxis key="x" dataKey="day" />,
        <ChartTooltip key="t" formatter={formatter} labelFormatter={labelFormatter} />,
      ],
      series,
    });
    const point = build(1);
    expect(point?.formattedLabel).toBe('UPI 468900');
    expect(point?.items[0].formattedValue).toBe('on 2 Nov');
    // As ChartTooltip gives them: (value, name, entry, entry index, payload of every series).
    const payload = [
      { dataKey: 'upi', name: 'UPI', value: 468900, color: '#00f', payload: data[1] },
      { dataKey: 'cards', name: 'Cards', value: 236800, color: '#0a0', payload: data[1] },
    ];
    expect(formatter.mock.calls[0]).toEqual([468900, 'UPI', payload[0], 0, payload]);
    expect(formatter.mock.calls[1]).toEqual([236800, 'Cards', payload[1], 1, payload]);
    expect(labelFormatter.mock.calls[0]).toEqual(['2 Nov', payload]);
  });

  describe('a row with a gap', () => {
    const gapData = [{ day: '1 Nov', upi: 412300, cards: null }];
    const formatter = jest.fn((value: unknown) => `₹${String(value)}`);

    it('leaves out a series with no value, as the tooltip does, and never formats it', () => {
      const build = createActivePointBuilder({
        data: gapData,
        children: [<ChartTooltip key="t" formatter={formatter} />],
        series,
      });
      const point = build(0);
      expect(point?.items.map((item) => item.dataKey)).toEqual(['upi']);
      expect(point?.items.some((item) => item.formattedValue.includes('null'))).toBe(false);
      expect(formatter).not.toHaveBeenCalledWith(
        null,
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.anything(),
      );
    });

    it('keeps it with filterNull false, with an empty formattedValue', () => {
      const build = createActivePointBuilder({
        data: gapData,
        children: [<ChartTooltip key="t" filterNull={false} />],
        series,
        valueFormat: INR,
      });
      expect(build(0)?.items[1]).toMatchObject({
        dataKey: 'cards',
        value: undefined,
        formattedValue: '',
      });
    });
  });

  it('takes a raw label from getLabel, and labelFormatter still writes formattedLabel', () => {
    const build = createActivePointBuilder({
      data,
      children: [
        <ChartTooltip key="t" labelFormatter={(label: unknown) => `Slice ${String(label)}`} />,
      ],
      series: [series[0]],
      getLabel: (row) => `name-${String(row.day)}`,
    });
    expect(build(0)).toMatchObject({ label: 'name-1 Nov', formattedLabel: 'Slice name-1 Nov' });
    expect(build(0)?.items[0].name).toBe('UPI');
  });

  it('reads the label from the Y axis of a vertical bar chart', () => {
    const build = createActivePointBuilder({
      data,
      children: [<ChartYAxis key="y" type="category" dataKey="day" />],
      series,
      labelAxisId: 'chart-y-axis',
    });
    expect(build(0)?.label).toBe('1 Nov');
  });
});

describe('useActivePointChange', () => {
  const Probe = ({
    index,
    onChange,
    value = 'a',
  }: {
    index?: number;
    onChange: (point: ChartActivePoint | null) => void;
    value?: string;
  }): null => {
    useActivePointChange(
      index,
      (i) => ({
        index: i,
        label: String(i),
        formattedLabel: String(i),
        items: [
          {
            dataKey: 'k',
            name: 'k',
            value,
            formattedValue: value,
            color: 'data.background.categorical.blue.moderate',
          },
        ],
      }),
      onChange,
    );
    return null;
  };

  it('calls again when the point reads differently at the same index', () => {
    const onChange = jest.fn();
    const { rerender } = render(<Probe index={1} onChange={onChange} />);
    rerender(<Probe index={1} onChange={onChange} />);
    expect(onChange).toHaveBeenCalledTimes(1);
    // New data or a new valueFormat at the same index: the point reads differently.
    rerender(<Probe index={1} value="b" onChange={onChange} />);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange.mock.calls[1][0].items[0].formattedValue).toBe('b');
  });

  it('calls null on unmount when a point was active, and nothing when none was', () => {
    const active = jest.fn();
    render(<Probe index={1} onChange={active} />).unmount();
    expect(active).toHaveBeenLastCalledWith(null);
    const idle = jest.fn();
    render(<Probe onChange={idle} />).unmount();
    expect(idle).not.toHaveBeenCalled();
  });

  it('sends a point with a NaN value once, not on every render', () => {
    const onChange = jest.fn();
    const nanPoint = (): ChartActivePoint => ({
      index: 0,
      label: '1 Nov',
      formattedLabel: '1 Nov',
      items: [
        {
          dataKey: 'upi',
          name: 'UPI',
          value: NaN,
          formattedValue: 'NaN',
          color: 'data.background.categorical.blue.moderate',
        },
      ],
    });
    // `tick` changes on each rerender, so the hook builds the point again each time.
    const Probe = ({ tick }: { tick: number }): JSX.Element => {
      useActivePointChange(0, nanPoint, onChange);
      return <span>{tick}</span>;
    };
    const { rerender } = render(<Probe tick={0} />);
    rerender(<Probe tick={1} />);
    rerender(<Probe tick={2} />);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('calls only when the index changes, and null when it goes', () => {
    const onChange = jest.fn();
    const { rerender } = render(<Probe onChange={onChange} />);
    expect(onChange).not.toHaveBeenCalled();
    rerender(<Probe index={1} onChange={onChange} />);
    rerender(<Probe index={1} onChange={onChange} />);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ index: 1 }));
    rerender(<Probe index={2} onChange={onChange} />);
    rerender(<Probe onChange={onChange} />);
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});

describe('onActivePointChange on the chart wrappers', () => {
  const pressArrow = async (container: HTMLElement): Promise<void> => {
    const surface = await waitFor(() => {
      const element = container.querySelector('.recharts-wrapper svg');
      expect(element).not.toBeNull();
      return element as SVGElement;
    });
    act(() => {
      surface.focus();
      fireEvent.focus(surface);
      fireEvent.keyDown(surface, { key: 'ArrowRight' });
    });
  };

  it('reports the point the arrow keys reach on a line chart', async () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data} valueFormat={INR} onActivePointChange={onChange}>
          <ChartXAxis dataKey="day" />
          <ChartYAxis />
          <ChartLine dataKey="upi" name="UPI" />
        </ChartLineWrapper>
      </Box>,
    );
    await pressArrow(container);
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const point = onChange.mock.calls[onChange.mock.calls.length - 1][0] as ChartActivePoint;
    expect(point.label).toBe(data[point.index].day);
    expect(point.items).toEqual([
      expect.objectContaining({ dataKey: 'upi', name: 'UPI', value: data[point.index].upi }),
    ]);
    expect(point.items[0].formattedValue).toMatch(/^₹/);
    expect(point.items[0].color).toMatch(/^data\.background\./);
  });

  it('reports the series of a line chart that sit inside a fragment', async () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data} onActivePointChange={onChange}>
          <>
            <ChartXAxis dataKey="day" />
            <ChartYAxis />
          </>
          <>
            <ChartLine dataKey="upi" name="UPI" />
            <ChartLine dataKey="cards" name="Cards" />
          </>
        </ChartLineWrapper>
      </Box>,
    );
    await pressArrow(container);
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const point = onChange.mock.calls[onChange.mock.calls.length - 1][0] as ChartActivePoint;
    expect(point.label).toBe(data[point.index].day);
    expect(point.items.map((item) => item.name)).toEqual(['UPI', 'Cards']);
  });

  it('reports the token a line with a custom colour is drawn in', async () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartLineWrapper data={data} onActivePointChange={onChange}>
          <ChartXAxis dataKey="day" />
          <ChartYAxis />
          <ChartLine dataKey="upi" name="UPI" color="data.background.categorical.green.moderate" />
        </ChartLineWrapper>
      </Box>,
    );
    await pressArrow(container);
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const point = onChange.mock.calls[onChange.mock.calls.length - 1][0] as ChartActivePoint;
    expect(point.items[0].color).toBe('data.background.categorical.green.moderate');
  });

  it.each(['area', 'bar'] as const)('reports the active point of a %s chart', async (kind) => {
    const onChange = jest.fn();
    const chart =
      kind === 'area' ? (
        <ChartAreaWrapper data={data} onActivePointChange={onChange}>
          <ChartXAxis dataKey="day" />
          <ChartYAxis />
          <ChartArea dataKey="upi" name="UPI" />
          <ChartArea dataKey="cards" name="Cards" />
        </ChartAreaWrapper>
      ) : (
        <ChartBarWrapper data={data} onActivePointChange={onChange}>
          <ChartXAxis dataKey="day" />
          <ChartYAxis />
          <ChartBar dataKey="upi" name="UPI" />
          <ChartBar dataKey="cards" name="Cards" />
        </ChartBarWrapper>
      );
    const { container } = renderWithTheme(
      <Box width="800px" height="400px">
        {chart}
      </Box>,
    );
    await pressArrow(container);
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const point = onChange.mock.calls[0][0] as ChartActivePoint;
    expect(point.items.map((item) => item.name)).toEqual(['UPI', 'Cards']);
  });

  it('reports the fill shade of each bar, not the shade of the line on top', async () => {
    const onChange = jest.fn();
    const fill = 'data.background.categorical.green.moderate' as const;
    const { container } = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartBarWrapper data={data} onActivePointChange={onChange}>
          <ChartXAxis dataKey="day" />
          <ChartYAxis />
          <ChartBar dataKey="upi" name="UPI" color={fill} />
          <ChartBar dataKey="cards" name="Cards" />
        </ChartBarWrapper>
      </Box>,
    );
    await pressArrow(container);
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const point = onChange.mock.calls[0][0] as ChartActivePoint;
    expect(point.items[0].color).toBe(fill);
    // The second bar takes the theme colour at its place: the faint shade a bar is filled with.
    expect(point.items[1].color).toMatch(/^data\.background\.categorical\.\w+\.faint$/);
    const fills = Array.from(
      container.querySelectorAll('.recharts-bar-rectangle rect'),
    ).map((rect) => rect.getAttribute('fill'));
    // The token resolves from the theme to the fill the bar draws.
    expect(fills).toContain(getIn(bladeTheme.colors.onLight, point.items[0].color!));
    expect(fills).toContain(getIn(bladeTheme.colors.onLight, point.items[1].color!));
  });

  it('reports the hovered slice of a donut chart', async () => {
    const onChange = jest.fn();
    const { container } = renderWithTheme(
      <Box width="800px" height="400px">
        <ChartDonutWrapper onActivePointChange={onChange}>
          <ChartDonut dataKey="upi" nameKey="day" data={data} />
          <ChartTooltip />
        </ChartDonutWrapper>
      </Box>,
    );
    // Every slice the donut draws, in data order. Hover each until one reports.
    const sectors = await waitFor(() => {
      const found = Array.from(container.querySelectorAll('.recharts-pie-sector path'));
      expect(found.length).toBeGreaterThan(0);
      return found;
    });
    for (const sector of sectors) {
      act(() => {
        fireEvent.mouseEnter(sector);
        fireEvent.mouseMove(sector);
      });
    }
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const point = onChange.mock.calls[onChange.mock.calls.length - 1][0] as ChartActivePoint;
    expect(point.label).toBe(data[point.index].day);
    expect(point.items[0].value).toBe(data[point.index].upi);
  });

  it('renders the same with no callback: no reporter, no change', () => {
    const render = (onChange?: () => void): string =>
      renderWithTheme(
        <Box width="800px" height="400px">
          <ChartDonutWrapper onActivePointChange={onChange}>
            <ChartDonut dataKey="upi" nameKey="day" data={data} />
          </ChartDonutWrapper>
        </Box>,
      ).container.innerHTML.replace(/recharts\d+-clip/g, 'clip');
    expect(render(jest.fn())).toBe(render());
  });
});
