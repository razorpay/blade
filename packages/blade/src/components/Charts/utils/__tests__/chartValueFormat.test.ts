import {
  formatChartValueCompact,
  formatChartValueFull,
  formatPercentFull,
  isWholeNumberData,
  readDataKey,
} from '../chartValueFormat';

describe('chart value formats, en-IN', () => {
  it.each([
    [0, '₹0'],
    [50000, '₹50K'],
    [150000, '₹1.5L'],
    [12000000, '₹1.2Cr'],
  ])('writes an INR tick %p as %s', (value, text) => {
    expect(formatChartValueCompact(value, { type: 'currency' })).toBe(text);
  });

  it('writes INR only: a currency code from untyped code changes nothing', () => {
    const usd = ({ type: 'currency', currency: 'USD' } as unknown) as { type: 'currency' };
    expect(formatChartValueCompact(150000, usd)).toBe('₹1.5L');
    expect(formatChartValueFull(150000, usd)).toBe('₹1,50,000.00');
  });

  it('writes count and percent ticks compact', () => {
    expect(formatChartValueCompact(150000, { type: 'count' })).toBe('1.5L');
    expect(formatChartValueCompact(1500, { type: 'count' })).toBe('1.5K');
    expect(formatChartValueCompact(12.5, { type: 'percent' })).toBe('12.5%');
    expect(formatChartValueCompact(12, { type: 'percent' })).toBe('12%');
  });

  it.each([
    [123450, { type: 'currency' as const }, '₹1,23,450.00'],
    [12000000, { type: 'currency' as const }, '₹1,20,00,000.00'],
    [123450, { type: 'count' as const }, '1,23,450'],
    [1234.567, { type: 'count' as const }, '1,234.57'],
    [12.345, { type: 'percent' as const }, '12.3%'],
  ])('writes %p in full as %s', (value, format, text) => {
    expect(formatChartValueFull(value, format)).toBe(text);
  });

  it('reads a number string, and keeps a value that is not a number', () => {
    expect(formatChartValueFull('123450', { type: 'count' })).toBe('1,23,450');
    expect(formatChartValueFull('n/a', { type: 'count' })).toBe('n/a');
    expect(formatChartValueCompact('n/a', { type: 'currency' })).toBe('n/a');
  });

  it('finds whole-number data in the plotted keys', () => {
    const rows = [
      { month: 'Jan', count: 3, average: 0.5 },
      { month: 'Feb', count: 0, average: 1 },
    ];
    expect(isWholeNumberData(rows, ['count'])).toBe(true);
    expect(isWholeNumberData(rows, ['count', 'average'])).toBe(false);
    // With no keys, each number in the rows counts.
    expect(isWholeNumberData(rows, [])).toBe(false);
    expect(isWholeNumberData([], ['count'])).toBe(true);
  });

  it('writes a share with 1 decimal', () => {
    expect(formatPercentFull(57.4585)).toBe('57.5%');
    expect(formatPercentFull(100)).toBe('100.0%');
  });
});

describe('a gap in the data', () => {
  it.each([null, undefined])('writes %p as blank, not as text', (value) => {
    expect(formatChartValueFull(value, { type: 'currency' })).toBe('');
    expect(formatChartValueCompact(value, { type: 'count' })).toBe('');
  });
});

describe('readDataKey', () => {
  it('reads a key of the row, else a dot path, as recharts does', () => {
    expect(readDataKey({ day: '1 Nov' }, 'day')).toBe('1 Nov');
    expect(readDataKey({ meta: { date: '1 Nov' } }, 'meta.date')).toBe('1 Nov');
    expect(readDataKey({ 'meta.date': 'flat' }, 'meta.date')).toBe('flat');
    expect(readDataKey({ meta: null }, 'meta.date')).toBeUndefined();
  });

  it('reads nested series keys for whole-number data', () => {
    expect(isWholeNumberData([{ metrics: { sales: 1.5 } }], ['metrics.sales'])).toBe(false);
    expect(isWholeNumberData([{ metrics: { sales: 2 } }], ['metrics.sales'])).toBe(true);
  });
});
