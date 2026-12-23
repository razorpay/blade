import React from 'react';
import dayjs from 'dayjs';
import userEvent from '@testing-library/user-event';
import { waitFor } from '@testing-library/react';
import { DatePicker } from '..';
import type { DatesRangeValue } from '../types';
import * as useIsMobileModule from '~utils/useIsMobile';
import renderWithTheme from '~utils/testing/renderWithTheme.web';

const humanize = (date: Date): string => dayjs(date).format('D MMM YYYY');
const dayOfMonth = (day: number): Date =>
  dayjs()
    .startOf('month')
    .add(day - 1, 'day')
    .toDate();
const dayButtonName = (date: Date): string => dayjs(date).format('D MMMM YYYY');
// Long enough for the effects to run on the old value before the parent catches up
const PARENT_DELAY_MS = 50;
const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const singlePresets = [
  { label: 'Tomorrow', value: (date: Date) => dayjs(date).add(1, 'day').toDate() },
  { label: 'In 1 day', value: (date: Date) => dayjs(date).add(1, 'day').toDate() },
  { label: 'In 7 days', value: (date: Date) => dayjs(date).add(7, 'day').toDate() },
  { label: 'Custom', value: () => null },
];

const rangePresets = [
  {
    label: 'Past 7 days',
    value: (date: Date): DatesRangeValue => [dayjs(date).subtract(7, 'day').toDate(), date],
  },
  { label: 'Custom', value: (): DatesRangeValue => [null, null] },
];

// A parent that updates `value` a moment after onChange, e.g. after a router / URL update
const LateSingleParent = ({
  initialValue,
  onApply,
}: {
  initialValue: Date;
  onApply: (value: unknown) => void;
}): React.ReactElement => {
  const [value, setValue] = React.useState<Date | null>(initialValue);
  return (
    <DatePicker
      label="Due date"
      selectionType="single"
      presets={singlePresets}
      showFooterActions={false}
      value={value}
      onChange={(date) => {
        setTimeout(() => setValue(date as Date | null), PARENT_DELAY_MS);
      }}
      onApply={onApply}
    />
  );
};

const LateRangeParent = ({
  initialValue,
  onApply,
}: {
  initialValue: DatesRangeValue;
  onApply: (value: unknown) => void;
}): React.ReactElement => {
  const [value, setValue] = React.useState<DatesRangeValue>(initialValue);
  return (
    <DatePicker
      label="Due date"
      selectionType="range"
      presets={rangePresets}
      showFooterActions={false}
      value={value}
      onChange={(dates) => {
        setTimeout(() => setValue(dates as DatesRangeValue), PARENT_DELAY_MS);
      }}
      onApply={onApply}
    />
  );
};

describe('<DatePicker /> close on pick (showFooterActions={false})', () => {
  jest.setTimeout(15000);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('waits for a late single parent and applies the clicked day, not the old one', async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    const { getByRole, queryByRole } = renderWithTheme(
      <LateSingleParent initialValue={dayOfMonth(15)} onApply={onApply} />,
    );

    await user.click(getByRole('combobox', { name: /Due date/i }));
    await waitFor(() => expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible());
    await user.click(getByRole('button', { name: dayButtonName(dayOfMonth(12)) }));

    await waitFor(() => expect(queryByRole('listbox', { name: 'Select Presets' })).toBeNull());
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(humanize(onApply.mock.calls[0][0])).toBe(humanize(dayOfMonth(12)));
  });

  it('keeps a late range parent open after the first click, and applies the new range', async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    const { getByRole, queryByRole } = renderWithTheme(
      <LateRangeParent
        initialValue={[dayOfMonth(10), dayjs(dayOfMonth(20)).endOf('day').toDate()]}
        onApply={onApply}
      />,
    );

    await user.click(getByRole('combobox', { name: /Due date/i }));
    await waitFor(() => expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible());
    await user.click(getByRole('button', { name: dayButtonName(dayOfMonth(12)) }));
    await wait(PARENT_DELAY_MS * 3);

    expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible();
    expect(onApply).not.toHaveBeenCalled();

    await user.click(getByRole('button', { name: dayButtonName(dayOfMonth(15)) }));
    await waitFor(() => expect(queryByRole('listbox', { name: 'Select Presets' })).toBeNull());
    expect(onApply).toHaveBeenCalledTimes(1);
    const [start, end] = onApply.mock.calls[0][0];
    expect(humanize(start)).toBe(humanize(dayOfMonth(12)));
    expect(humanize(end)).toBe(humanize(dayOfMonth(15)));
  });

  it('keeps the card open when the header moves to another month or the same one', async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    const { getByRole, getByText, queryByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        showFooterActions={false}
        defaultValue={dayOfMonth(15)}
        onApply={onApply}
      />,
    );
    const otherMonth = dayjs().month() === 0 ? dayjs().month(1) : dayjs().month(0);

    await user.click(getByRole('combobox', { name: /Due date/i }));
    await waitFor(() => expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible());

    // Another month: the date follows it, but nothing is applied
    await user.click(getByRole('button', { name: 'Change month' }));
    await user.click(getByText(otherMonth.format('MMM')));
    expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible();

    // The same month again
    await user.click(getByRole('button', { name: 'Change month' }));
    await user.click(getByText(otherMonth.format('MMM')));
    expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible();
    expect(onApply).not.toHaveBeenCalled();

    // A day click is the pick
    const day = otherMonth.date(10).toDate();
    await user.click(getByRole('button', { name: dayButtonName(day) }));
    await waitFor(() => expect(queryByRole('listbox', { name: 'Select Presets' })).toBeNull());
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(humanize(onApply.mock.calls[0][0])).toBe(humanize(day));
  });

  it('applies a mobile preset that lands on the date already held', async () => {
    jest.spyOn(useIsMobileModule, 'useIsMobile').mockReturnValue(true);
    const onApply = jest.fn();
    // The sheet animates in with pointer-events: none, which jsdom never finishes
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const tomorrow = dayjs().add(1, 'day').toDate();
    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        showFooterActions={false}
        defaultValue={tomorrow}
        onApply={onApply}
      />,
    );

    await user.click(getByRole('combobox', { name: /Due date/i }));
    await waitFor(() => expect(getByRole('radio', { name: 'In 1 day' })).toBeInTheDocument());
    // Matched from the date, "Tomorrow" is selected; "In 1 day" lands on the same date
    await user.click(getByRole('radio', { name: 'In 1 day' }));

    await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));
    expect(humanize(onApply.mock.calls[0][0])).toBe(humanize(tomorrow));
  });

  it('applies the new range for a mobile preset with a late range parent', async () => {
    jest.spyOn(useIsMobileModule, 'useIsMobile').mockReturnValue(true);
    const onApply = jest.fn();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { getByRole } = renderWithTheme(
      <LateRangeParent
        initialValue={[dayOfMonth(10), dayjs(dayOfMonth(20)).endOf('day').toDate()]}
        onApply={onApply}
      />,
    );

    await user.click(getByRole('combobox', { name: /Due date/i }));
    await waitFor(() => expect(getByRole('radio', { name: 'Past 7 days' })).toBeInTheDocument());
    await user.click(getByRole('radio', { name: 'Past 7 days' }));

    await waitFor(() => expect(onApply).toHaveBeenCalledTimes(1));
    await wait(PARENT_DELAY_MS * 3);
    expect(onApply).toHaveBeenCalledTimes(1);
    const [start, end] = onApply.mock.calls[0][0];
    expect(humanize(start)).toBe(humanize(dayjs().subtract(7, 'day').toDate()));
    expect(humanize(end)).toBe(humanize(new Date()));
  });

  it('calls onPresetChange once when a controlled preset is cleared', async () => {
    const onPresetChange = jest.fn();
    const ControlledPreset = (): React.ReactElement => {
      const [value, setValue] = React.useState<Date | null>(dayjs().add(7, 'day').toDate());
      const [preset, setPreset] = React.useState<string | null>('In 7 days');
      return (
        <DatePicker
          label="Due date"
          selectionType="single"
          presets={singlePresets}
          showClearButton
          value={value}
          onChange={(date) => setValue(date as Date | null)}
          preset={preset}
          onPresetChange={(change) => {
            onPresetChange(change);
            setPreset(change.preset);
          }}
        />
      );
    };
    const user = userEvent.setup();
    const { getByLabelText } = renderWithTheme(<ControlledPreset />);

    await user.click(getByLabelText('Clear Input Content'));

    expect(onPresetChange).toHaveBeenCalledTimes(1);
    expect(onPresetChange).toHaveBeenCalledWith({ preset: null });
  });
});
