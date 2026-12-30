import React from 'react';
import { fireEvent, within } from '@testing-library/react-native';
import { Path, Stop } from 'react-native-svg';
import { ChartDonutWrapper, ChartDonut, ChartDonutCell } from '../DonutChart';
import { getDonutSlice } from '../donutShape';
import { ChartLegendSwatch } from '../../utils/ChartLegendSwatch';
import { ChartLegend, ChartTooltip } from '../../CommonChartComponents';
import renderWithTheme from '~utils/testing/renderWithTheme.native';
import { Box } from '~components/Box';

beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
afterAll(() => jest.restoreAllMocks());

const mockData = [
  { name: 'Desktop', value: 400 },
  { name: 'Mobile', value: 300 },
  { name: 'Tablet', value: 300 },
  { name: 'Other', value: 200 },
];

const chartData = [
  { name: 'Group A', value: 400 },
  { name: 'Group B', value: 300 },
  { name: 'Group C', value: 300 },
  { name: 'Group D', value: 200 },
  { name: 'Group E', value: 100 },
];

const LAYOUT_EVENT = {
  nativeEvent: { layout: { width: 400, height: 400, x: 0, y: 0 } },
};

// react-native does not run layout in the jest environment, so slices only
// render once we manually flush an onLayout event with a concrete size.
const flushLayout = (getByTestId: (id: string) => unknown): void => {
  fireEvent(getByTestId('donut-chart-canvas') as never, 'layout', LAYOUT_EVENT);
};

describe('<DonutChart /> (native)', () => {
  it('should render basic DonutChart', () => {
    const { toJSON, getByTestId } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper>
          <ChartDonut data={mockData} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    flushLayout(getByTestId);
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render DonutChart with center text', () => {
    const { toJSON, getByTestId } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper content={{ label: 'Total', value: '1200' }}>
          <ChartDonut data={mockData} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    flushLayout(getByTestId);
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render DonutChart with all radius sizes', () => {
    (['small', 'medium', 'large'] as const).forEach((radius) => {
      const { toJSON, getByTestId } = renderWithTheme(
        <Box width="400px" height="400px">
          <ChartDonutWrapper>
            <ChartDonut data={mockData} dataKey="value" nameKey="name" radius={radius} />
          </ChartDonutWrapper>
        </Box>,
      );
      flushLayout(getByTestId);
      expect(toJSON()).toMatchSnapshot();
    });
  });

  it('should render DonutChart with all chart types', () => {
    (['circle', 'semicircle'] as const).forEach((type) => {
      const { toJSON, getByTestId } = renderWithTheme(
        <Box width="400px" height="400px">
          <ChartDonutWrapper>
            <ChartDonut data={mockData} dataKey="value" nameKey="name" type={type} />
          </ChartDonutWrapper>
        </Box>,
      );
      flushLayout(getByTestId);
      expect(toJSON()).toMatchSnapshot();
    });
  });

  it('should render DonutChart with custom cell colors', () => {
    const { toJSON, getByTestId } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper>
          <ChartDonut data={chartData} dataKey="value" nameKey="name">
            <ChartDonutCell color="data.background.categorical.gray.moderate" />
            <ChartDonutCell color="data.background.categorical.blue.moderate" />
            <ChartDonutCell color="data.background.categorical.orange.moderate" />
            <ChartDonutCell color="data.background.categorical.red.moderate" />
            <ChartDonutCell color="data.background.categorical.purple.moderate" />
          </ChartDonut>
        </ChartDonutWrapper>
      </Box>,
    );
    flushLayout(getByTestId);
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render DonutChart with custom center position', () => {
    const { toJSON, getByTestId } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper>
          <ChartDonut data={mockData} dataKey="value" nameKey="name" cx="60%" cy="40%" />
        </ChartDonutWrapper>
      </Box>,
    );
    flushLayout(getByTestId);
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render an interactive legend and tooltip', () => {
    const { toJSON, getByTestId } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper content={{ label: 'Total', value: '1300' }}>
          <ChartDonut data={chartData} dataKey="value" nameKey="name" />
          <ChartLegend />
          <ChartTooltip />
        </ChartDonutWrapper>
      </Box>,
    );
    flushLayout(getByTestId);
    expect(toJSON()).toMatchSnapshot();
  });

  it('should handle empty data without crashing', () => {
    const { toJSON } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper>
          <ChartDonut data={[]} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should handle data with null values without crashing', () => {
    const dataWithNulls = [
      { name: 'Desktop', value: 400 },
      { name: 'Mobile', value: null },
      { name: 'Tablet', value: 300 },
    ];
    const { toJSON, getByTestId } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper>
          <ChartDonut data={dataWithNulls} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    flushLayout(getByTestId);
    expect(toJSON()).toMatchSnapshot();
  });
});

describe('<DonutChart /> interactions (native)', () => {
  it('should fire onSelectedDataKeysChange and deselect when a legend item is pressed', () => {
    const onSelectedDataKeysChange = jest.fn();
    const { getByText } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper>
          <ChartDonut data={chartData} dataKey="value" nameKey="name" />
          <ChartLegend onSelectedDataKeysChange={onSelectedDataKeysChange} />
        </ChartDonutWrapper>
      </Box>,
    );

    fireEvent.press(getByText('Group D'));

    expect(onSelectedDataKeysChange).toHaveBeenCalledTimes(1);
    const { dataKey, selectedKeysArray } = onSelectedDataKeysChange.mock.calls[0][0];
    expect(dataKey).toBe('Group D');
    expect(selectedKeysArray).not.toContain('Group D');
    expect(selectedKeysArray).toContain('Group A');
  });

  it('should render pre-filtered with defaultSelectedDataKeys and re-add on press', () => {
    const onSelectedDataKeysChange = jest.fn();
    const { getByText } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper>
          <ChartDonut data={chartData} dataKey="value" nameKey="name" />
          <ChartLegend
            defaultSelectedDataKeys={['Group D', 'Group E']}
            onSelectedDataKeysChange={onSelectedDataKeysChange}
          />
        </ChartDonutWrapper>
      </Box>,
    );

    // 'Group A' starts deselected → pressing it should add it back.
    fireEvent.press(getByText('Group A'));

    expect(onSelectedDataKeysChange).toHaveBeenCalledTimes(1);
    const { dataKey, selectedKeysArray } = onSelectedDataKeysChange.mock.calls[0][0];
    expect(dataKey).toBe('Group A');
    expect(selectedKeysArray).toContain('Group A');
    expect(selectedKeysArray).toEqual(expect.arrayContaining(['Group A', 'Group D', 'Group E']));
  });

  it('should support a controlled selectedDataKeys legend', () => {
    const onSelectedDataKeysChange = jest.fn();
    const { getByText } = renderWithTheme(
      <Box width="400px" height="400px">
        <ChartDonutWrapper>
          <ChartDonut data={chartData} dataKey="value" nameKey="name" />
          <ChartLegend
            selectedDataKeys={['Group A']}
            onSelectedDataKeysChange={onSelectedDataKeysChange}
          />
        </ChartDonutWrapper>
      </Box>,
    );

    fireEvent.press(getByText('Group B'));

    expect(onSelectedDataKeysChange).toHaveBeenCalledTimes(1);
    const { selectedKeysArray } = onSelectedDataKeysChange.mock.calls[0][0];
    expect(selectedKeysArray).toEqual(expect.arrayContaining(['Group A', 'Group B']));
  });

  it.each([
    ['default', null],
    [
      'custom',
      [
        <ChartDonutCell key="a" color="data.background.categorical.gold.faint" />,
        <ChartDonutCell key="b" color="data.background.sequential.blue.300" />,
      ],
    ],
  ])('should give the legend swatches the colours of the slices: %s colours', (_, cells) => {
    const data = mockData.slice(0, 2);
    const { getByTestId, getByLabelText, UNSAFE_getAllByType: getAllByType } = renderWithTheme(
      <ChartDonutWrapper>
        <ChartDonut data={data} dataKey="value" nameKey="name">
          {cells}
        </ChartDonut>
        <ChartLegend />
      </ChartDonutWrapper>,
    );
    flushLayout(getByTestId);

    // A slice's gradient ends in its own colour, at the outer edge.
    const sliceColors = getAllByType(Stop)
      .filter(({ props }) => props.offset === 1)
      .map(({ props }) => props.stopColor);
    const swatchColors = data.map(({ name }) => {
      const { UNSAFE_getByType: getInItem } = within(getByLabelText(name));
      return getInItem(ChartLegendSwatch).props.startColor;
    });
    expect(sliceColors).toHaveLength(2);
    expect(swatchColors).toEqual(sliceColors);
  });
});

describe('<DonutChart /> thin slices (native)', () => {
  it('should draw slices under 1% with a thinner stroke, so they do not overlap', () => {
    const data = [900, 60, 20, 8, 5, 4, 2, 1].map((value) => ({ name: `Item ${value}`, value }));
    const { getByTestId, UNSAFE_getAllByType: getAllByType } = renderWithTheme(
      <ChartDonutWrapper>
        <ChartDonut data={data} dataKey="value" nameKey="name" />
      </ChartDonutWrapper>,
    );
    flushLayout(getByTestId);

    const strokeWidths = getAllByType(Path).map(({ props }) => props.strokeWidth);
    expect(strokeWidths).toHaveLength(data.length);
    expect(strokeWidths[0]).toBe(8);
    const thinSlices = strokeWidths.slice(3);
    expect(Math.max(...thinSlices)).toBeLessThan(4);
    expect(thinSlices).toEqual([...thinSlices].sort((a, b) => b - a));
  });
});

describe('<DonutChart /> with more slices than chart colours (native)', () => {
  it('should start the colours again', () => {
    const data = Array.from({ length: 46 }, (_, index) => ({ name: `Item ${index}`, value: 1 }));
    const { getByTestId, UNSAFE_getAllByType: getAllByType } = renderWithTheme(
      <ChartDonutWrapper>
        <ChartDonut data={data} dataKey="value" nameKey="name" />
      </ChartDonutWrapper>,
    );
    flushLayout(getByTestId);

    const colors = getAllByType(Stop)
      .filter(({ props }) => props.offset === 1)
      .map(({ props }) => props.stopColor);
    expect(colors).toHaveLength(46);
    expect(colors[45]).toBe(colors[0]);
  });
});

describe('getDonutSlice on the UI thread (native)', () => {
  // Jest calls a worklet as a plain function, which hides a value missing on the UI thread. This runs
  // the source reanimated sends there, with only the values it sends along.
  it('should draw the same slice as on the JS thread', () => {
    const { __initData: initData, _closure } = (getDonutSlice as unknown) as {
      __initData: { code: string };
      _closure: Record<string, unknown>;
    };
    // eslint-disable-next-line no-new-func, @typescript-eslint/no-implied-eval
    const uiThreadSlice = new Function(`return ${initData.code}`)() as typeof getDonutSlice;
    const slice = {
      cx: 100,
      cy: 100,
      innerRadius: 50,
      outerRadius: 80,
      startAngle: 90,
      endAngle: 0,
    };

    expect(uiThreadSlice.call({ _closure }, slice)).toEqual(getDonutSlice(slice));
  });
});
