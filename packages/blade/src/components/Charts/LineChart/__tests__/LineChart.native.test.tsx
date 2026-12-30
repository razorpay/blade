import React from 'react';
import { fireEvent } from '@testing-library/react-native';
import { ClipPath, Path, Rect } from 'react-native-svg';
import { ChartLineWrapper, ChartLine } from '../LineChart';
import {
  ChartXAxis,
  ChartYAxis,
  ChartCartesianGrid,
  ChartTooltip,
  ChartLegend,
  ChartReferenceLine,
  ChartReferenceBand,
} from '../../CommonChartComponents';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
afterAll(() => jest.restoreAllMocks());

const mockData = [
  { name: 'Jan', sales: 4000, profit: 2000, revenue: 6000 },
  { name: 'Feb', sales: 3000, profit: 1500, revenue: 4500 },
  { name: 'Mar', sales: 2000, profit: 1000, revenue: 3000 },
  { name: 'Apr', sales: 5000, profit: 2500, revenue: 7500 },
];

// Helper: fire a layout event so the chart has non-zero size and renders SVG.
const fireLayout = (element: unknown, width = 400, height = 300): void => {
  fireEvent(element as never, 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width, height } },
  });
};

describe('<ChartLineWrapper /> (native)', () => {
  it('should render a single line', () => {
    const { toJSON } = renderWithTheme(
      <ChartLineWrapper data={mockData}>
        <ChartLine dataKey="sales" />
      </ChartLineWrapper>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render multiple lines with legend, grid and axes', () => {
    const { toJSON } = renderWithTheme(
      <ChartLineWrapper data={mockData}>
        <ChartCartesianGrid />
        <ChartXAxis dataKey="name" />
        <ChartYAxis />
        <ChartLegend />
        <ChartLine dataKey="sales" name="Sales" />
        <ChartLine dataKey="profit" name="Profit" />
        <ChartLine dataKey="revenue" name="Revenue" />
      </ChartLineWrapper>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render different line types', () => {
    const { toJSON } = renderWithTheme(
      <ChartLineWrapper data={mockData}>
        <ChartLine dataKey="sales" type="linear" />
        <ChartLine dataKey="profit" type="monotone" />
        <ChartLine dataKey="revenue" type="step" />
      </ChartLineWrapper>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render different stroke styles', () => {
    const { toJSON } = renderWithTheme(
      <ChartLineWrapper data={mockData}>
        <ChartLine dataKey="sales" strokeStyle="solid" />
        <ChartLine dataKey="profit" strokeStyle="dashed" />
        <ChartLine dataKey="revenue" strokeStyle="dotted" />
      </ChartLineWrapper>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render custom and sequential colors', () => {
    const { toJSON } = renderWithTheme(
      <ChartLineWrapper data={mockData}>
        <ChartLine dataKey="sales" color="data.background.categorical.gray.moderate" />
        <ChartLine dataKey="profit" color="data.background.sequential.blue.400" />
      </ChartLineWrapper>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render with dots enabled', () => {
    const { toJSON } = renderWithTheme(
      <ChartLineWrapper data={mockData}>
        <ChartLine dataKey="sales" dot={true} />
      </ChartLineWrapper>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render empty-state copy when data is empty', () => {
    const { getByText } = renderWithTheme(
      <ChartLineWrapper data={[]}>
        <ChartLine dataKey="sales" />
      </ChartLineWrapper>,
    );
    expect(getByText('No data to display')).toBeTruthy();
  });

  it('should render with connectNulls and a null value', () => {
    const dataWithNulls = [
      { name: 'Jan', sales: 4000 },
      { name: 'Feb', sales: null },
      { name: 'Mar', sales: 2000 },
    ];
    const { toJSON } = renderWithTheme(
      <ChartLineWrapper data={dataWithNulls}>
        <ChartLine dataKey="sales" connectNulls={true} />
      </ChartLineWrapper>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render a dashed bridge segment across nulls when connectNullsStyle is "dashed"', () => {
    const dataWithNulls = [
      { name: 'Jan', sales: 4000 },
      { name: 'Feb', sales: null },
      { name: 'Mar', sales: 2000 },
    ];
    const { getAllByTestId, getByTestId } = renderWithTheme(
      <ChartLineWrapper data={dataWithNulls} testID="dashed-bridge">
        <ChartLine dataKey="sales" connectNulls={true} connectNullsStyle="dashed" />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('dashed-bridge-layout'));
    const paths = getAllByTestId('line-path-sales');
    // Two solid data segments (no dash) plus a dashed bridge connecting them. react-native-svg
    // normalizes the '5 5' dash string into ['5', '5'].
    expect(paths.length).toBeGreaterThanOrEqual(3);
    const dashValues = paths.map((path) => {
      const dash = path.props.strokeDasharray;
      return Array.isArray(dash) ? dash.join(' ') : dash;
    });
    expect(dashValues).toContain('5 5');
    // The solid data segments must not carry the dashed pattern.
    expect(dashValues.filter((dash) => dash === '5 5')).toHaveLength(1);
  });

  it('should render a horizontal reference line (y)', () => {
    const { toJSON, getByTestId } = renderWithTheme(
      <ChartLineWrapper data={mockData} testID="ref-h">
        <ChartYAxis />
        <ChartLine dataKey="sales" />
        <ChartReferenceLine y={4000} label="Target" />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('ref-h-layout'));
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render a vertical reference line (x)', () => {
    const { toJSON, getByTestId } = renderWithTheme(
      <ChartLineWrapper data={mockData} testID="ref-v">
        <ChartXAxis dataKey="name" />
        <ChartLine dataKey="sales" />
        <ChartReferenceLine x="Feb" label="Launch" />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('ref-v-layout'));
    expect(toJSON()).toMatchSnapshot();
  });

  it('should toggle a line off when its legend entry is pressed', () => {
    const onSelectedDataKeysChange = jest.fn();
    const { getByTestId, queryAllByTestId } = renderWithTheme(
      <ChartLineWrapper data={mockData} testID="toggle">
        <ChartLegend onSelectedDataKeysChange={onSelectedDataKeysChange} />
        <ChartLine dataKey="sales" name="Sales" />
        <ChartLine dataKey="profit" name="Profit" />
      </ChartLineWrapper>,
    );

    fireLayout(getByTestId('toggle-layout'));
    expect(queryAllByTestId('line-path-profit').length).toBeGreaterThan(0);

    fireEvent.press(getByTestId('legend-profit'));

    expect(onSelectedDataKeysChange).toHaveBeenCalledTimes(1);
    expect(onSelectedDataKeysChange).toHaveBeenCalledWith({
      dataKey: 'profit',
      selectedKeysArray: ['sales'],
    });
    expect(queryAllByTestId('line-path-profit').length).toBe(0);
    expect(queryAllByTestId('line-path-sales').length).toBeGreaterThan(0);
  });

  it('should draw each legend swatch as a line in its series style', () => {
    const { getByTestId } = renderWithTheme(
      <ChartLineWrapper data={mockData} testID="swatch">
        <ChartLegend />
        <ChartLine dataKey="sales" name="Sales" strokeStyle="solid" />
        <ChartLine dataKey="profit" name="Profit" strokeStyle="dashed" />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('swatch-layout'));

    const lineOf = (dataKey: string): { strokeDasharray?: string; strokeWidth?: number } =>
      getByTestId(`legend-swatch-${dataKey}`).findAll(
        (node) => node.props.x1 !== undefined && node.props.strokeWidth !== undefined,
      )[0].props;

    expect(lineOf('sales').strokeDasharray).toBeUndefined();
    expect(lineOf('sales').strokeWidth).toBe(2);
    expect(lineOf('profit').strokeDasharray).toBeTruthy();
  });

  it('should honor controlled selectedDataKeys', () => {
    const { getByTestId, queryAllByTestId } = renderWithTheme(
      <ChartLineWrapper data={mockData} testID="controlled">
        <ChartLegend selectedDataKeys={['sales']} />
        <ChartLine dataKey="sales" name="Sales" />
        <ChartLine dataKey="profit" name="Profit" />
      </ChartLineWrapper>,
    );

    fireLayout(getByTestId('controlled-layout'));
    expect(queryAllByTestId('line-path-sales').length).toBeGreaterThan(0);
    expect(queryAllByTestId('line-path-profit').length).toBe(0);
  });

  it('shows a tooltip on tap, keeps it after release, and toggles it off on re-tap', () => {
    const { getByTestId, queryByText } = renderWithTheme(
      <ChartLineWrapper data={mockData} testID="scrub">
        <ChartXAxis dataKey="name" />
        <ChartTooltip />
        <ChartLine dataKey="sales" name="Sales" />
      </ChartLineWrapper>,
    );

    // Single view owns BOTH onLayout and the responder (mirrors AreaChart), so
    // layout + responder events fire on the same `scrub-layout` testID.
    const surface = getByTestId('scrub-layout');
    fireLayout(surface);
    const at = { nativeEvent: { locationX: 40, locationY: 100 } };

    // Tap → tooltip appears (taps use touchStart/touchEnd, not responder events,
    // so parent ScrollViews can still scroll vertically).
    fireEvent(surface, 'touchStart', at);
    fireEvent(surface, 'touchEnd', at);
    expect(queryByText('Sales')).toBeTruthy();

    // Tapping the same index again toggles the selection (and tooltip) off.
    fireEvent(surface, 'touchStart', at);
    fireEvent(surface, 'touchEnd', at);
    expect(queryByText('Sales')).toBeFalsy();
  });

  it('should render with negative data values', () => {
    const negativeData = [
      { name: 'Jan', profit: 2000 },
      { name: 'Feb', profit: -1500 },
      { name: 'Mar', profit: 3000 },
      { name: 'Apr', profit: -500 },
    ];
    const { toJSON, getByTestId } = renderWithTheme(
      <ChartLineWrapper data={negativeData} testID="negative">
        <ChartCartesianGrid />
        <ChartXAxis dataKey="name" />
        <ChartYAxis />
        <ChartLine dataKey="profit" name="Profit" />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('negative-layout'));
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render with all-negative data without a positive yMax', () => {
    const allNegativeData = [
      { name: 'Jan', profit: -2000 },
      { name: 'Feb', profit: -1500 },
      { name: 'Mar', profit: -3000 },
      { name: 'Apr', profit: -500 },
    ];
    const { toJSON, getByTestId } = renderWithTheme(
      <ChartLineWrapper data={allNegativeData} testID="all-negative">
        <ChartCartesianGrid />
        <ChartXAxis dataKey="name" />
        <ChartYAxis />
        <ChartLine dataKey="profit" name="Profit" />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('all-negative-layout'));
    expect(toJSON()).toMatchSnapshot();
  });

  it('should ignore null cells when computing y-domain (connectNulls)', () => {
    const sparseData = [
      { name: 'Jan', sales: 4000 },
      { name: 'Feb', sales: null },
      { name: 'Mar', sales: 4200 },
      { name: 'Apr', sales: 4100 },
    ];
    const { toJSON, getByTestId } = renderWithTheme(
      <ChartLineWrapper data={sparseData} testID="sparse-null">
        <ChartCartesianGrid />
        <ChartXAxis dataKey="name" />
        <ChartYAxis />
        <ChartLine dataKey="sales" name="Sales" connectNulls />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('sparse-null-layout'));
    expect(toJSON()).toMatchSnapshot();
  });

  it('should omit null series rows from the tooltip by default (filterNull)', () => {
    const sparseData = [
      { name: 'Jan', sales: 4000, profit: 2000 },
      { name: 'Feb', sales: null, profit: 1500 },
      { name: 'Mar', sales: 4200, profit: 1800 },
    ];
    const { getByTestId, getByText, queryByText } = renderWithTheme(
      <ChartLineWrapper data={sparseData} testID="null-tooltip">
        <ChartTooltip />
        <ChartLine dataKey="sales" name="Sales" connectNulls />
        <ChartLine dataKey="profit" name="Profit" />
      </ChartLineWrapper>,
    );

    const surface = getByTestId('null-tooltip-layout');
    fireLayout(surface);

    // Scrub to Feb (index 1) — layout 400 wide, 3 points → spacing ~200.
    const atFeb = {
      nativeEvent: { locationX: 40 + 200, locationY: 150, pageX: 240, pageY: 150 },
    };
    fireEvent(surface, 'responderGrant', atFeb);
    // Null series omitted (Recharts filterNull=true default); non-null series kept.
    expect(queryByText('Sales')).toBeFalsy();
    expect(queryByText('—')).toBeFalsy();
    expect(getByText('Profit')).toBeTruthy();
    expect(getByText('1500')).toBeTruthy();
  });

  it('should show a placeholder for null tooltip values when filterNull={false}', () => {
    const sparseData = [
      { name: 'Jan', sales: 4000 },
      { name: 'Feb', sales: null },
      { name: 'Mar', sales: 4200 },
    ];
    const { getByTestId, getByText, queryByText } = renderWithTheme(
      <ChartLineWrapper data={sparseData} testID="null-tooltip-show">
        <ChartTooltip filterNull={false} />
        <ChartLine dataKey="sales" name="Sales" connectNulls />
      </ChartLineWrapper>,
    );

    const surface = getByTestId('null-tooltip-show-layout');
    fireLayout(surface);

    const atFeb = {
      nativeEvent: { locationX: 40 + 200, locationY: 150, pageX: 240, pageY: 150 },
    };
    fireEvent(surface, 'responderGrant', atFeb);
    expect(getByText('Sales')).toBeTruthy();
    expect(getByText('—')).toBeTruthy();
    expect(queryByText('0')).toBeFalsy();
  });

  it('should resolve nested dataKeys like metrics.sales', () => {
    const nestedData = [
      { date: '2023-01-01', metrics: { sales: 4000, profit: 2000 } },
      { date: '2023-02-01', metrics: { sales: 3000, profit: 1500 } },
    ];
    const { getByTestId, queryAllByTestId, getByText } = renderWithTheme(
      <ChartLineWrapper data={nestedData} testID="nested">
        <ChartXAxis dataKey="date" />
        <ChartYAxis />
        <ChartTooltip />
        <ChartLine dataKey="metrics.sales" name="Sales" />
        <ChartLine dataKey="metrics.profit" name="Profit" />
      </ChartLineWrapper>,
    );

    const surface = getByTestId('nested-layout');
    fireLayout(surface);
    expect(queryAllByTestId('line-path-metrics.sales').length).toBeGreaterThan(0);
    expect(queryAllByTestId('line-path-metrics.profit').length).toBeGreaterThan(0);

    fireEvent(surface, 'responderGrant', {
      nativeEvent: { locationX: 40, locationY: 100 },
    });
    expect(getByText('Sales')).toBeTruthy();
    expect(getByText('4000')).toBeTruthy();
    expect(getByText('Profit')).toBeTruthy();
    expect(getByText('2000')).toBeTruthy();
  });

  it('should apply ChartYAxis tickFormatter to y-axis labels', () => {
    const formatCurrency = (value: number): string => `$${Math.round(value / 1000)}K`;
    const { getByTestId, toJSON } = renderWithTheme(
      <ChartLineWrapper data={mockData} testID="y-format">
        <ChartYAxis tickFormatter={formatCurrency} />
        <ChartLine dataKey="sales" />
      </ChartLineWrapper>,
    );

    fireLayout(getByTestId('y-format-layout'));
    // react-native-svg exposes tick labels via the TSpan `content` prop.
    const tree = JSON.stringify(toJSON());
    // Domain max for sales (5000) nice-ceils to 5000; ticks include 0 and 5000.
    expect(tree).toContain('"$0K"');
    expect(tree).toContain('"$5K"');
  });

  it('should accept a testID via metaAttribute', () => {
    const { getByTestId } = renderWithTheme(
      <ChartLineWrapper data={mockData} testID="line-chart-test">
        <ChartLine dataKey="sales" />
      </ChartLineWrapper>,
    );
    expect(getByTestId('line-chart-test')).toBeTruthy();
  });

  it('should render a reference band with a legend entry', () => {
    const rangeData = [
      { name: 'Jan', sales: 4000, min: 3000, max: 5000 },
      { name: 'Feb', sales: 3000, min: 2200, max: 4200 },
      { name: 'Mar', sales: 2000, min: 1500, max: 3200 },
      { name: 'Apr', sales: 5000, min: 3500, max: 6000 },
    ];
    const { toJSON, getByTestId } = renderWithTheme(
      <ChartLineWrapper data={rangeData} testID="range">
        <ChartReferenceBand lowerDataKey="min" upperDataKey="max" name="Reference band" />
        <ChartXAxis dataKey="name" />
        <ChartYAxis />
        <ChartLegend />
        <ChartLine dataKey="sales" name="Sales" />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('range-layout'));
    expect(getByTestId('legend-reference-band-standalone')).toBeTruthy();
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render a color-matched band + legend entry per line with a range', () => {
    const multiData = [
      {
        name: 'Jan',
        payments: 62,
        paymentsMin: 50,
        paymentsMax: 74,
        refunds: 50,
        refundsMin: 38,
        refundsMax: 62,
      },
      {
        name: 'Feb',
        payments: 66,
        paymentsMin: 54,
        paymentsMax: 78,
        refunds: 52,
        refundsMin: 40,
        refundsMax: 64,
      },
      {
        name: 'Mar',
        payments: 70,
        paymentsMin: 58,
        paymentsMax: 82,
        refunds: 58,
        refundsMin: 46,
        refundsMax: 70,
      },
      {
        name: 'Apr',
        payments: 74,
        paymentsMin: 62,
        paymentsMax: 86,
        refunds: 60,
        refundsMin: 48,
        refundsMax: 72,
      },
    ];
    const { toJSON, getByTestId } = renderWithTheme(
      <ChartLineWrapper data={multiData} testID="multi">
        <ChartXAxis dataKey="name" />
        <ChartYAxis />
        <ChartLegend />
        <ChartLine
          dataKey="payments"
          name="Payments"
          rangeLowerDataKey="paymentsMin"
          rangeUpperDataKey="paymentsMax"
          rangeName="Payments industry range"
        />
        <ChartLine
          dataKey="refunds"
          name="Refunds"
          rangeLowerDataKey="refundsMin"
          rangeUpperDataKey="refundsMax"
          rangeName="Refunds industry range"
        />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('multi-layout'));
    // One legend swatch per line band.
    expect(getByTestId('legend-reference-band-payments')).toBeTruthy();
    expect(getByTestId('legend-reference-band-refunds')).toBeTruthy();
    expect(toJSON()).toMatchSnapshot();
  });
});

// Last in the file: each render takes a chart id, and the snapshots above keep theirs.
describe('<ChartLineWrapper /> web-only props (native)', () => {
  it('warns in development that the display options work on web only', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { toJSON } = renderWithTheme(
      <ChartLineWrapper data={mockData} valueFormat={{ type: 'count' }}>
        <ChartCartesianGrid showBorder lineWidth="thin" />
        <ChartYAxis labelPosition="overlap" />
        <ChartLegend placement="top" gap="spacing.7" />
        <ChartLine dataKey="sales" />
      </ChartLineWrapper>,
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        'valueFormat, ChartCartesianGrid lineWidth, ChartCartesianGrid showBorder, ChartYAxis labelPosition, ChartLegend placement, ChartLegend gap works on web only',
      ),
    );
    // The native chart draws as with none of them.
    const plain = renderWithTheme(
      <ChartLineWrapper data={mockData}>
        <ChartCartesianGrid />
        <ChartYAxis />
        <ChartLegend />
        <ChartLine dataKey="sales" />
      </ChartLineWrapper>,
    );
    expect(JSON.stringify(toJSON())).toBe(JSON.stringify(plain.toJSON()));
    warn.mockRestore();
  });

  it('does not warn with no web-only prop', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    renderWithTheme(
      <ChartLineWrapper data={mockData}>
        <ChartLine dataKey="sales" />
      </ChartLineWrapper>,
    );
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('works on web only'));
    warn.mockRestore();
  });

  it('should share the wash between all the lines, hidden ones too', () => {
    const getWashAlphas = (ui: React.ReactElement): number[] => {
      const { getByTestId, toJSON } = renderWithTheme(ui);
      fireLayout(getByTestId('wash-layout'));
      // react-native-svg packs a stop's opacity into the top 8 bits of its colour.
      const washes = JSON.stringify(toJSON()).matchAll(
        /"name":"line-[^"]*-wash-\d+"[^}]*?"gradient":\[0,(-?\d+)/g,
      );
      return Array.from(washes, ([, color]) => Math.floor(Number(color) / 2 ** 24));
    };

    expect(
      getWashAlphas(
        <ChartLineWrapper data={mockData} testID="wash">
          <ChartLine dataKey="sales" />
        </ChartLineWrapper>,
      ),
    ).toEqual([Math.round(0.18 * 255)]);
    expect(
      getWashAlphas(
        <ChartLineWrapper data={mockData} testID="wash">
          <ChartLegend selectedDataKeys={['sales']} />
          <ChartLine dataKey="sales" />
          <ChartLine dataKey="profit" />
        </ChartLineWrapper>,
      ),
    ).toEqual([Math.round(0.09 * 255)]);
  });
});

describe('<ChartLineWrapper /> wash baseline (native)', () => {
  it.each([
    ['at the bottom when every value is above zero', [10, 40, 20], 1],
    ['at zero when values go both ways', [-50, 50, -20], 0.5],
    ['at the top when every value is below zero', [-10, -40, -20], 0],
  ])('should end the wash %s', (_name, values, share) => {
    const { getByTestId, UNSAFE_getAllByType: getAllByType } = renderWithTheme(
      <ChartLineWrapper data={values.map((value) => ({ value }))} testID="wash">
        <ChartLine dataKey="value" />
      </ChartLineWrapper>,
    );
    fireLayout(getByTestId('wash-layout'));

    const plotHeight = getAllByType(ClipPath)[0].findByType(Rect).props.height;
    const wash = getAllByType(Path).find(({ props }) => /-wash-0/.test(props.fill))!.props.d;
    const [, endY, startY] = /L \S+ (\S+) L \S+ (\S+) Z$/.exec(wash)!;
    expect(Number(endY)).toBeCloseTo(plotHeight * share);
    expect(startY).toBe(endY);
  });
});
