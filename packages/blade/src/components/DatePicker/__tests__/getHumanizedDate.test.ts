import { getHumanizedDate } from '../utils';

describe('getHumanizedDate', () => {
  const locale = 'en';

  it('should format a single date with the year', () => {
    const result = getHumanizedDate({
      date: new Date(2026, 5, 7),
      locale,
      selectionType: 'single',
    });

    expect(result).toBe('7 Jun 2026');
  });

  it('should format a same-month range as a compact day range with a single month/year', () => {
    const result = getHumanizedDate({
      date: [new Date(2026, 5, 1), new Date(2026, 5, 23)],
      locale,
      selectionType: 'range',
    });

    expect(result).toBe('1-23 Jun 2026');
  });

  it('should format a range that starts and ends on the same day as a single date', () => {
    const result = getHumanizedDate({
      date: [new Date(2026, 10, 10), new Date(2026, 10, 10)],
      locale,
      selectionType: 'range',
    });

    expect(result).toBe('10 Nov 2026');
  });

  it('should treat a same-day range with different times as a single date', () => {
    const result = getHumanizedDate({
      date: [new Date(2026, 10, 10, 0, 0, 0), new Date(2026, 10, 10, 23, 59, 59)],
      locale,
      selectionType: 'range',
    });

    expect(result).toBe('10 Nov 2026');
  });

  it('should keep both days for a range across two consecutive days', () => {
    const result = getHumanizedDate({
      date: [new Date(2026, 10, 10), new Date(2026, 10, 11)],
      locale,
      selectionType: 'range',
    });

    expect(result).toBe('10-11 Nov 2026');
  });

  it('should format a same-year, different-month range without repeating the year on the start date', () => {
    const result = getHumanizedDate({
      date: [new Date(2026, 5, 7), new Date(2026, 6, 12)],
      locale,
      selectionType: 'range',
    });

    expect(result).toBe('7 Jun - 12 Jul 2026');
  });

  it('should format a cross-year range with the year on both dates', () => {
    const result = getHumanizedDate({
      date: [new Date(2025, 11, 28), new Date(2026, 0, 3)],
      locale,
      selectionType: 'range',
    });

    expect(result).toBe('28 Dec 2025 - 3 Jan 2026');
  });

  it('should format a range with only the start date selected', () => {
    const result = getHumanizedDate({
      date: [new Date(2026, 5, 7), null],
      locale,
      selectionType: 'range',
    });

    expect(result).toBe('7 Jun 2026');
  });

  it('should return an empty string when the date is null', () => {
    const result = getHumanizedDate({
      date: null,
      locale,
      selectionType: 'range',
    });

    expect(result).toBe('');
  });

  it('should return an empty string for an empty range', () => {
    const result = getHumanizedDate({
      date: [null, null],
      locale,
      selectionType: 'range',
    });

    expect(result).toBe('');
  });
});
