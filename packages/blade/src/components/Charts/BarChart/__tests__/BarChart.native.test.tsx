import React from 'react';
import { Pressable } from 'react-native';
import { fireEvent } from '@testing-library/react-native';
import {
  ChartTooltip,
  ChartBar,
  ChartBarWrapper,
  ChartXAxis,
  ChartYAxis,
  ChartLegend,
  ChartCartesianGrid,
  ChartReferenceLine,
} from '~components/Charts';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

const sampleData = [
  { month: 'Jan', revenue: 100, refunds: 20 },
  { month: 'Feb', revenue: 140, refunds: 25 },
  { month: 'Mar', revenue: 180, refunds: 30 },
];

describe('<ChartBarWrapper /> (native)', () => {
  it('renders horizontal grouped bars', () => {
    const { toJSON } = renderWithTheme(
      <ChartBarWrapper data={sampleData}>
        <ChartCartesianGrid />
        <ChartXAxis dataKey="month" />
        <ChartYAxis />
        <ChartBar dataKey="revenue" name="Revenue" />
        <ChartBar dataKey="refunds" name="Refunds" />
        <ChartLegend />
      </ChartBarWrapper>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('renders empty-state copy when data is empty', () => {
    const { getByText } = renderWithTheme(
      <ChartBarWrapper data={[]}>
        <ChartXAxis dataKey="month" />
        <ChartYAxis />
        <ChartBar dataKey="revenue" />
      </ChartBarWrapper>,
    );
    expect(getByText('No data to display')).toBeTruthy();
  });

  it('renders a horizontal reference line at y=120', () => {
    const { toJSON } = renderWithTheme(
      <ChartBarWrapper data={sampleData}>
        <ChartXAxis dataKey="month" />
        <ChartYAxis />
        <ChartBar dataKey="revenue" />
        <ChartReferenceLine y={120} label="Target" />
      </ChartBarWrapper>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('reports the fill shade of each bar with onActivePointChange', () => {
    const onActivePointChange = jest.fn();
    const fill = 'data.background.categorical.green.moderate' as const;
    const { UNSAFE_getByType: getByType } = renderWithTheme(
      <ChartBarWrapper data={sampleData} onActivePointChange={onActivePointChange}>
        <ChartXAxis dataKey="month" />
        <ChartYAxis />
        <ChartTooltip />
        <ChartBar dataKey="revenue" name="Revenue" color={fill} />
        <ChartBar dataKey="refunds" name="Refunds" />
      </ChartBarWrapper>,
    );
    const surface = getByType(Pressable);
    fireEvent(surface, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 300 } },
    });
    fireEvent.press(surface, { nativeEvent: { locationX: 200, locationY: 100 } });
    expect(onActivePointChange).toHaveBeenCalled();
    const point = onActivePointChange.mock.calls[0][0];
    expect(point.items[0].color).toBe(fill);
    // The second bar takes the theme colour at its place: the faint shade a bar is filled with.
    expect(point.items[1].color).toMatch(/^data\.background\.categorical\.\w+\.faint$/);
  });

  it('reports the tapped point with onActivePointChange and no ChartTooltip', () => {
    const onActivePointChange = jest.fn();
    const { UNSAFE_getByType: getByType, queryByText } = renderWithTheme(
      <ChartBarWrapper data={sampleData} onActivePointChange={onActivePointChange}>
        <ChartXAxis dataKey="month" />
        <ChartYAxis />
        <ChartBar dataKey="revenue" name="Revenue" />
      </ChartBarWrapper>,
    );
    const surface = getByType(Pressable);
    fireEvent(surface, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 300 } },
    });
    fireEvent.press(surface, { nativeEvent: { locationX: 200, locationY: 100 } });
    expect(onActivePointChange).toHaveBeenCalledTimes(1);
    const point = onActivePointChange.mock.calls[0][0];
    expect(point.label).toBe(sampleData[point.index].month);
    expect(point.items[0]).toMatchObject({
      name: 'Revenue',
      value: sampleData[point.index].revenue,
    });
    // No ChartTooltip: no tooltip shows.
    expect(queryByText('Revenue')).toBeNull();
    // A second tap on the same bar clears the point.
    fireEvent.press(surface, { nativeEvent: { locationX: 200, locationY: 100 } });
    expect(onActivePointChange).toHaveBeenLastCalledWith(null);
  });

  it('reads the label from the X axis with layout="vertical", which native draws as columns', () => {
    const onActivePointChange = jest.fn();
    const { UNSAFE_getByType: getByType } = renderWithTheme(
      <ChartBarWrapper
        data={sampleData}
        layout="vertical"
        onActivePointChange={onActivePointChange}
      >
        <ChartXAxis dataKey="month" />
        <ChartYAxis />
        <ChartBar dataKey="revenue" name="Revenue" />
      </ChartBarWrapper>,
    );
    const surface = getByType(Pressable);
    fireEvent(surface, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 300 } },
    });
    fireEvent.press(surface, { nativeEvent: { locationX: 200, locationY: 100 } });
    const point = onActivePointChange.mock.calls[0][0];
    expect(point.label).toBe(sampleData[point.index].month);
  });
});
