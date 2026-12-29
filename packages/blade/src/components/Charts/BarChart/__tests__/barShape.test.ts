import {
  getBarGradient,
  getBarPath,
  getBarSize,
  getBarValueEnd,
  getStackPosition,
} from '../barShape';

describe('barShape', () => {
  it('should find the value end of a bar from its layout and sign', () => {
    expect(getBarValueEnd({ isHorizontalBar: false, isNegative: false })).toBe('top');
    expect(getBarValueEnd({ isHorizontalBar: false, isNegative: true })).toBe('bottom');
    expect(getBarValueEnd({ isHorizontalBar: true, isNegative: false })).toBe('right');
    expect(getBarValueEnd({ isHorizontalBar: true, isNegative: true })).toBe('left');
  });

  it('should round only the value end of a column', () => {
    expect(getBarPath({ x: 0, y: 0, width: 16, height: 100, radius: 4, valueEnd: 'top' })).toBe(
      'M0,100 V4 Q0,0 4,0 H12 Q16,0 16,4 V100 Z',
    );
  });

  it('should round only the value end of a horizontal bar', () => {
    expect(getBarPath({ x: 0, y: 0, width: 100, height: 20, radius: 4, valueEnd: 'right' })).toBe(
      'M0,0 H96 Q100,0 100,4 V16 Q100,20 96,20 H0 Z',
    );
  });

  it('should cap the radius on a thin or short bar', () => {
    // 4px wide: each corner gets at most half the width.
    expect(getBarPath({ x: 0, y: 0, width: 4, height: 100, radius: 4, valueEnd: 'top' })).toBe(
      'M0,100 V2 Q0,0 2,0 H2 Q4,0 4,2 V100 Z',
    );
    // 1px tall: the corner gets at most the height.
    expect(getBarPath({ x: 0, y: 0, width: 16, height: 1, radius: 4, valueEnd: 'top' })).toBe(
      'M0,1 V1 Q0,0 1,0 H15 Q16,0 16,1 V1 Z',
    );
  });

  it('should turn a negative width or height round and draw nothing for an empty bar', () => {
    expect(
      getBarPath({ x: 10, y: 50, width: 16, height: -50, radius: 0, valueEnd: 'bottom' }),
    ).toBe('M10,0 V50 Q10,50 10,50 H26 Q26,50 26,50 V0 Z');
    expect(getBarPath({ x: 0, y: 0, width: 0, height: 10, radius: 4, valueEnd: 'top' })).toBe('');
  });

  it('should leave the gap on the base side of a stacked segment', () => {
    // A column: the gap comes off the bottom.
    expect(
      getBarPath({ x: 0, y: 0, width: 16, height: 100, radius: 0, valueEnd: 'top', baseGap: 4 }),
    ).toBe('M0,96 V0 Q0,0 0,0 H16 Q16,0 16,0 V96 Z');
    // A horizontal bar: the gap comes off the left.
    expect(
      getBarPath({ x: 0, y: 0, width: 100, height: 20, radius: 0, valueEnd: 'right', baseGap: 4 }),
    ).toBe('M4,0 H100 Q100,0 100,0 V20 Q100,20 100,20 H4 Z');
    // A segment no taller than the gap draws nothing.
    expect(
      getBarPath({ x: 0, y: 0, width: 16, height: 3, radius: 0, valueEnd: 'top', baseGap: 4 }),
    ).toBe('');
  });

  it('should run the gradient from the value end to the base', () => {
    expect(getBarGradient('top')).toEqual({ x1: 0, y1: 0, x2: 0, y2: 1, baseOpacity: 0.48 });
    expect(getBarGradient('right')).toEqual({ x1: 1, y1: 0, x2: 0, y2: 0, baseOpacity: 0.56 });
  });

  it('should find the base and outer segment of a stack for each row', () => {
    const stackDataKeys = ['website', 'app', 'links'];
    const row = { website: 10, app: 5, links: 2 };
    expect(getStackPosition({ dataKey: 'website', stackDataKeys, row })).toEqual({
      isBase: true,
      isOuter: false,
    });
    expect(getStackPosition({ dataKey: 'links', stackDataKeys, row })).toEqual({
      isBase: false,
      isOuter: true,
    });
    // The outer segment has no value in this row, so the one under it is outer.
    expect(
      getStackPosition({ dataKey: 'app', stackDataKeys, row: { website: 10, app: 5, links: 0 } }),
    ).toEqual({ isBase: false, isOuter: true });
  });

  it('should read nested data keys when it finds the base and outer segment', () => {
    const stackDataKeys = ['metrics.sales', 'metrics.profit'];
    const row = { metrics: { sales: 10, profit: 5 } };
    expect(getStackPosition({ dataKey: 'metrics.sales', stackDataKeys, row })).toEqual({
      isBase: true,
      isOuter: false,
    });
    expect(getStackPosition({ dataKey: 'metrics.profit', stackDataKeys, row })).toEqual({
      isBase: false,
      isOuter: true,
    });
  });
});

describe('getBarSize', () => {
  const size = (plotSize: number, isHorizontalBar = false): number | undefined =>
    getBarSize({ plotSize, categoryCount: 5, barsPerGroup: 3, isHorizontalBar });

  it('should be 16px for a column and 20px for a horizontal bar when there is room', () => {
    expect(size(1000)).toBe(16);
    expect(size(1000, true)).toBe(20);
  });

  it('should shrink so the bars, their 4px gaps and a fifth of empty space fit', () => {
    // 50px a category, 40px for the group, 32px for three bars.
    expect(size(250)).toBe(10);
    expect(size(250, true)).toBe(10);
  });

  it('should leave it to recharts when the bars cannot fit or there is no data', () => {
    expect(size(50)).toBeUndefined();
    expect(
      getBarSize({ plotSize: 500, categoryCount: 0, barsPerGroup: 0, isHorizontalBar: false }),
    ).toBeUndefined();
  });
});
