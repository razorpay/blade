import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react';
import { ChartDonutWrapper, ChartDonut, ChartDonutCell } from '../DonutChart';
import { ChartLegend } from '../../CommonChartComponents';
import renderWithTheme from '~utils/testing/renderWithTheme';
import assertAccessible from '~utils/testing/assertAccessible';
import { Box } from '~components/Box/Box';
import { bladeTheme } from '~tokens/theme';

const mockData = [
  { name: 'Desktop', value: 400, color: '#0088FE' },
  { name: 'Mobile', value: 300, color: '#00C49F' },
  { name: 'Tablet', value: 300, color: '#FFBB28' },
  { name: 'Desktop', value: 200, color: '#FF8042' },
];

const mockDataWithNulls = [
  { name: 'Desktop', value: 400 },
  { name: 'Mobile', value: null },
  { name: 'Tablet', value: 300 },
  { name: 'Desktop', value: 200 },
];

const errorCodeData = [
  { name: 'GATEWAY_ERROR', value: 80 },
  { name: 'BAD_REQUEST_ERROR', value: 20 },
];

// Mock recharts ResponsiveContainer to have fixed dimensions for testing
jest.mock('recharts', () => {
  const OriginalModule = jest.requireActual('recharts');
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <OriginalModule.ResponsiveContainer width={400} height={400}>
        {children}
      </OriginalModule.ResponsiveContainer>
    ),
  };
});

describe('<DonutChart />', () => {
  it('should render basic DonutChart with single data series', () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={mockData} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should render DonutChart with center text', () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper content={{ value: 'Total: 1000' }}>
          <ChartDonut data={mockData} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should render DonutChart with different radius sizes', () => {
    const radiusSizes = ['small', 'medium', 'large'] as const;

    radiusSizes.forEach((radius) => {
      const { container } = renderWithTheme(
        <Box width="500px" height="500px">
          <ChartDonutWrapper>
            <ChartDonut data={mockData} dataKey="value" nameKey="name" radius={radius} />
          </ChartDonutWrapper>
        </Box>,
      );
      expect(container).toMatchSnapshot();
    });
  });

  it('should render DonutChart with different chart types', () => {
    const chartTypes = ['circle', 'semicircle'] as const;

    chartTypes.forEach((type) => {
      const { container } = renderWithTheme(
        <Box width="500px" height="500px">
          <ChartDonutWrapper>
            <ChartDonut data={mockData} dataKey="value" nameKey="name" type={type} />
          </ChartDonutWrapper>
        </Box>,
      );
      expect(container).toMatchSnapshot();
    });
  });

  it('should render DonutChart with custom colors', () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={mockData} dataKey="value" nameKey="name">
            <ChartDonutCell color="data.background.categorical.gray.moderate" />
            <ChartDonutCell color="data.background.categorical.blue.moderate" />
          </ChartDonut>
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });
  it('should render DonutChart with custom center position', () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={mockData} dataKey="value" nameKey="name" cx="60%" cy="40%" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should handle empty data array', () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={[]} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should handle data with null values', () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={mockDataWithNulls} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should handle data with missing properties', () => {
    const incompleteData = [
      { name: 'Desktop', value: 400 },
      { name: 'Mobile' }, // missing value
      { name: 'Tablet', value: 300 },
    ];

    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={incompleteData} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should not have accessibility violations', async () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={mockData} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    await assertAccessible(container);
  });

  it('should select dynamically added donut legend items by default before user interaction', async () => {
    const DynamicDonutChart = (): React.ReactElement => {
      const [data, setData] = React.useState([errorCodeData[0]]);

      React.useEffect(() => {
        setData(errorCodeData);
      }, []);

      return (
        <Box width="500px" height="500px">
          <ChartDonutWrapper>
            <ChartDonut data={data} dataKey="value" nameKey="name" />
            <ChartLegend />
          </ChartDonutWrapper>
        </Box>
      );
    };

    const { getByText } = renderWithTheme(<DynamicDonutChart />);

    await waitFor(() => expect(getByText('BAD_REQUEST_ERROR')).toBeInTheDocument());

    expect(getByText('GATEWAY_ERROR')).toHaveStyle({ textDecoration: 'none' });
    expect(getByText('BAD_REQUEST_ERROR')).toHaveStyle({ textDecoration: 'none' });
  });

  it('should strike through donut legend items when they are not selected', () => {
    const { getByText } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={errorCodeData} dataKey="value" nameKey="name" />
          <ChartLegend />
        </ChartDonutWrapper>
      </Box>,
    );

    fireEvent.click(getByText('BAD_REQUEST_ERROR'));

    expect(getByText('BAD_REQUEST_ERROR')).toHaveStyle({ textDecoration: 'line-through' });
  });
});

describe('<ChartDonut />', () => {
  it('should render ChartDonut with default props', () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={mockData} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should render ChartDonut with custom dataKey and nameKey', () => {
    const customData = [
      { category: 'Desktop', count: 400 },
      { category: 'Mobile', count: 300 },
      { category: 'Tablet', count: 300 },
    ];

    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={customData} dataKey="count" nameKey="category" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should render ChartDonut with all radius sizes', () => {
    const radiusSizes = ['small', 'medium', 'large'] as const;

    radiusSizes.forEach((radius) => {
      const { container } = renderWithTheme(
        <Box width="500px" height="500px">
          <ChartDonutWrapper>
            <ChartDonut data={mockData} dataKey="value" nameKey="name" radius={radius} />
          </ChartDonutWrapper>
        </Box>,
      );
      expect(container).toMatchSnapshot();
    });
  });

  it('should render ChartDonut with all chart types', () => {
    const chartTypes = ['circle', 'semicircle'] as const;

    chartTypes.forEach((type) => {
      const { container } = renderWithTheme(
        <Box width="500px" height="500px">
          <ChartDonutWrapper>
            <ChartDonut data={mockData} dataKey="value" nameKey="name" type={type} />
          </ChartDonutWrapper>
        </Box>,
      );
      expect(container).toMatchSnapshot();
    });
  });

  it('should render ChartDonut with custom center coordinates', () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={mockData} dataKey="value" nameKey="name" cx="40%" cy="60%" />
        </ChartDonutWrapper>
      </Box>,
    );
    expect(container).toMatchSnapshot();
  });
});

// Kept last: the snapshots above hold React's generated ids, which count up through the file.
describe('<ChartDonutCell />', () => {
  it('should draw data items without a ChartDonutCell in their theme colour', () => {
    const getSliceColors = (cells?: React.ReactElement[]): (string | null)[] => {
      const { container, unmount } = renderWithTheme(
        <Box width="500px" height="500px">
          <ChartDonutWrapper>
            <ChartDonut data={mockData} dataKey="value" nameKey="name">
              {cells}
            </ChartDonut>
          </ChartDonutWrapper>
        </Box>,
      );
      const colors = Array.from(
        container.querySelectorAll('radialGradient stop:last-child'),
      ).map((stop) => stop.getAttribute('stop-color'));
      unmount();
      return colors;
    };

    const themeSliceColors = getSliceColors();
    const sliceColors = getSliceColors([
      <ChartDonutCell key="0" color="data.background.categorical.gray.moderate" />,
      <ChartDonutCell key="1" color="data.background.categorical.pink.moderate" />,
    ]);

    expect(sliceColors).toHaveLength(mockData.length);
    expect(sliceColors.slice(0, 2)).not.toEqual(themeSliceColors.slice(0, 2));
    expect(sliceColors.slice(2)).toEqual(themeSliceColors.slice(2));
  });

  it('should keep data items without a ChartDonutCell in the legend and the ring', () => {
    const data = [...errorCodeData, { name: 'SERVER_ERROR', value: 50 }];
    const { container, getByText } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={data} dataKey="value" nameKey="name">
            {data.slice(0, -1).map((item) => (
              <ChartDonutCell key={item.name} color="data.background.categorical.gray.moderate" />
            ))}
          </ChartDonut>
          <ChartLegend />
        </ChartDonutWrapper>
      </Box>,
    );

    expect(getByText('SERVER_ERROR')).toBeInTheDocument();
    expect(container.querySelectorAll('radialGradient')).toHaveLength(data.length);
  });

  it('should use the colour of a lone ChartDonutCell', () => {
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={errorCodeData} dataKey="value" nameKey="name">
            <ChartDonutCell color="data.background.categorical.pink.moderate" />
          </ChartDonut>
        </ChartDonutWrapper>
      </Box>,
    );

    const [firstSlice, secondSlice] = Array.from(
      container.querySelectorAll('radialGradient stop:last-child'),
    ).map((stop) => stop.getAttribute('stop-color'));
    expect(firstSlice).toBe(bladeTheme.colors.onLight.data.background.categorical.pink.moderate);
    expect(secondSlice).toBe(bladeTheme.colors.onLight.data.background.categorical.green.intense);
  });
});

describe('thin slices', () => {
  it('should draw slices under 1% with a thinner stroke, so they do not overlap', async () => {
    const data = [900, 60, 20, 8, 5, 4, 2, 1].map((value) => ({ name: `Item ${value}`, value }));
    const { container } = renderWithTheme(
      <Box width="500px" height="500px">
        <ChartDonutWrapper>
          <ChartDonut data={data} dataKey="value" nameKey="name" />
        </ChartDonutWrapper>
      </Box>,
    );
    const getStrokeWidths = (): number[] =>
      Array.from(container.querySelectorAll('.recharts-pie-sector path')).map((slice) =>
        Number(slice.getAttribute('stroke-width')),
      );

    // The ring draws in: wait until its widest slice has full corners and its thinnest is there.
    await waitFor(() => {
      expect(getStrokeWidths()[0]).toBe(8);
      expect(getStrokeWidths()[data.length - 1]).toBeGreaterThan(0);
    });
    const strokeWidths = getStrokeWidths();
    expect(strokeWidths).toHaveLength(data.length);
    const thinSlices = strokeWidths.slice(3);
    expect(Math.max(...thinSlices)).toBeLessThan(4);
    expect(thinSlices).toEqual([...thinSlices].sort((a, b) => b - a));
  });
});
