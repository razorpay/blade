import dayjs from 'dayjs';
import type { PresetValue } from './types';

const isSameDay = (date1: Date, date2: Date): boolean =>
  date1.toDateString() === date2.toDateString();

// Helper function to check if two preset values (single dates or ranges) are the same
export const isSamePreset = (
  value1: PresetValue | null | undefined,
  value2: PresetValue | null | undefined,
): boolean => {
  if (value1 instanceof Date || value2 instanceof Date) {
    return value1 instanceof Date && value2 instanceof Date && isSameDay(value1, value2);
  }

  if (!value1?.[0] || !value1?.[1]) return false;
  if (!value2?.[0] || !value2?.[1]) return false;

  return isSameDay(value1[0], value2[0]) && isSameDay(value1[1], value2[1]);
};

// A preset is "Custom" when it doesn't resolve to a complete date selection
export const isCustomPresetValue = (
  value: PresetValue | null | undefined,
  selectionType: 'single' | 'range',
): boolean => {
  if (selectionType === 'single') {
    return !(value instanceof Date);
  }
  const range = value as [Date | null, Date | null] | null | undefined;
  return !(range?.[0] instanceof Date && range?.[1] instanceof Date);
};

// A single date that can't be picked on the calendar can't be picked through a preset either
export const isDateUnavailable = (
  date: Date,
  {
    minDate,
    maxDate,
    excludeDate,
  }: { minDate?: Date; maxDate?: Date; excludeDate?: (date: Date) => boolean },
): boolean => {
  if (minDate && dayjs(date).isBefore(minDate, 'day')) return true;
  if (maxDate && dayjs(date).isAfter(maxDate, 'day')) return true;
  return Boolean(excludeDate?.(date));
};
