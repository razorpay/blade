import React from 'react';
import dayjs from 'dayjs';
import userEvent from '@testing-library/user-event';
import { act, waitFor } from '@testing-library/react';
import { DatePicker } from '..';
import * as trailingTextFit from '../trailingTextFit';
import type { DatesRangeValue } from '../types';
import * as useIsMobileModule from '~utils/useIsMobile';
import renderWithTheme from '~utils/testing/renderWithTheme.web';

const humanize = (date: Date): string => dayjs(date).format('D MMM YYYY');

const singlePresets = [
  { label: 'Today', value: (date: Date) => date },
  { label: 'Tomorrow', value: (date: Date) => dayjs(date).add(1, 'day').toDate() },
  { label: 'In 7 days', value: (date: Date) => dayjs(date).add(7, 'day').toDate() },
  { label: 'In 30 days', value: (date: Date) => dayjs(date).add(30, 'day').toDate() },
  { label: 'Custom', value: () => null },
];

const openPicker = async (
  user: ReturnType<typeof userEvent.setup>,
  getByRole: ReturnType<typeof renderWithTheme>['getByRole'],
): Promise<void> => {
  await user.click(getByRole('combobox', { name: /Due date/i }));
  await waitFor(() => expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible());
};

describe('<DatePicker /> presets with selectionType="single"', () => {
  jest.setTimeout(15000);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders the presets sidebar for a single date', async () => {
    const user = userEvent.setup();
    const { getByRole, getAllByRole } = renderWithTheme(
      <DatePicker label="Due date" selectionType="single" presets={singlePresets} />,
    );

    await openPicker(user, getByRole);
    const options = getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'Today',
      'Tomorrow',
      'In 7 days',
      'In 30 days',
      'Custom',
    ]);
    // Nothing picked yet, so Custom is marked
    expect(getByRole('option', { name: 'Custom' })).toHaveAttribute('aria-selected', 'true');
  });

  it('waits for Apply by default after a preset is picked', async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        onApply={onApply}
      />,
    );

    await openPicker(user, getByRole);
    await user.click(getByRole('option', { name: 'In 7 days' }));

    expect(getByRole('option', { name: 'In 7 days' })).toHaveAttribute('aria-selected', 'true');
    expect(onApply).not.toHaveBeenCalled();

    await user.click(getByRole('button', { name: /Apply/i }));
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(humanize(onApply.mock.calls[0][0])).toBe(humanize(dayjs().add(7, 'day').toDate()));
  });

  it('applies a preset and closes the card when showFooterActions is false', async () => {
    const onApply = jest.fn();
    const onChange = jest.fn();
    const user = userEvent.setup();
    const { getByRole, queryByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        showFooterActions={false}
        onApply={onApply}
        onChange={onChange}
      />,
    );

    await openPicker(user, getByRole);
    expect(queryByRole('button', { name: /Apply/i })).toBeNull();
    await user.click(getByRole('option', { name: 'In 30 days' }));

    await waitFor(() => expect(queryByRole('listbox', { name: 'Select Presets' })).toBeNull());
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(humanize(onApply.mock.calls[0][0])).toBe(humanize(dayjs().add(30, 'day').toDate()));
    expect(humanize(onChange.mock.calls[onChange.mock.calls.length - 1][0])).toBe(
      humanize(dayjs().add(30, 'day').toDate()),
    );
  });

  it('keeps the card open when Custom is picked', async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        showFooterActions={false}
        defaultValue={dayjs().add(7, 'day').toDate()}
        onApply={onApply}
      />,
    );

    await openPicker(user, getByRole);
    await user.click(getByRole('option', { name: 'Custom' }));

    expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible();
    expect(getByRole('option', { name: 'Custom' })).toHaveAttribute('aria-selected', 'true');
    expect(onApply).not.toHaveBeenCalled();
  });

  it('reports the picked preset label through onPresetChange, and null for a calendar day', async () => {
    const onPresetChange = jest.fn();
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        onPresetChange={onPresetChange}
      />,
    );

    await openPicker(user, getByRole);
    await user.click(getByRole('option', { name: 'Tomorrow' }));
    expect(onPresetChange).toHaveBeenLastCalledWith({ preset: 'Tomorrow' });

    const day = dayjs().add(3, 'day');
    await user.click(getByRole('button', { name: day.format('D MMMM YYYY') }));
    expect(onPresetChange).toHaveBeenLastCalledWith({ preset: null });
  });

  it('keeps a controlled preset selected even when the date no longer matches it', async () => {
    const user = userEvent.setup();
    // "In 30 days" picked five days ago: the date is now 25 days away, not 30
    const value = dayjs().add(25, 'day').toDate();
    const { getByRole, getByDisplayValue } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        value={value}
        preset="In 30 days"
        displayFormat="compact"
      />,
    );

    expect(getByDisplayValue('In 30 days')).toBeInTheDocument();

    await openPicker(user, getByRole);
    expect(getByRole('option', { name: 'In 30 days' })).toHaveAttribute('aria-selected', 'true');
    expect(getByRole('option', { name: 'Custom' })).toHaveAttribute('aria-selected', 'false');
  });

  it('keeps a controlled preset when focus moves into the open card', async () => {
    const onPresetChange = jest.fn();
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        value={dayjs().add(25, 'day').toDate()}
        preset="In 30 days"
        onPresetChange={onPresetChange}
        showFooterActions={false}
      />,
    );

    await openPicker(user, getByRole);
    // Moving focus out of the input re-parses its text: not a new selection
    await user.click(getByRole('button', { name: /next/i }));

    expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible();
    expect(onPresetChange).not.toHaveBeenCalled();
    expect(getByRole('option', { name: 'In 30 days' })).toHaveAttribute('aria-selected', 'true');
  });

  it('restores the previous preset on Cancel', async () => {
    const onPresetChange = jest.fn();
    const user = userEvent.setup();
    const { getByRole, getByDisplayValue } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        defaultValue={dayjs().add(7, 'day').toDate()}
        onPresetChange={onPresetChange}
        displayFormat="compact"
      />,
    );

    await openPicker(user, getByRole);
    await user.click(getByRole('option', { name: 'In 30 days' }));
    expect(onPresetChange).toHaveBeenLastCalledWith({ preset: 'In 30 days' });

    await user.click(getByRole('button', { name: /Cancel/i }));
    await waitFor(() => expect(getByDisplayValue('In 7 days')).toBeInTheDocument());
    // The label held when the card opened (none picked: matched from the date) comes back
    expect(onPresetChange).toHaveBeenLastCalledWith({ preset: null });
  });

  it('applies and closes on a calendar day after Custom, with showFooterActions false', async () => {
    const onApply = jest.fn();
    const onPresetChange = jest.fn();
    const user = userEvent.setup();
    const { getByRole, queryByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        showFooterActions={false}
        onApply={onApply}
        onPresetChange={onPresetChange}
      />,
    );

    await openPicker(user, getByRole);
    await user.click(getByRole('option', { name: 'Custom' }));
    const day = dayjs().add(3, 'day');
    // Near the end of a month, day+3 is in the next month and the calendar opens on the current one
    if (day.format('YYYY-MM') !== dayjs().format('YYYY-MM')) {
      await user.click(getByRole('button', { name: 'Next' }));
    }
    await user.click(getByRole('button', { name: day.format('D MMMM YYYY') }));

    await waitFor(() => expect(queryByRole('listbox', { name: 'Select Presets' })).toBeNull());
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(humanize(onApply.mock.calls[0][0])).toBe(humanize(day.toDate()));
    expect(onPresetChange).toHaveBeenLastCalledWith({ preset: null });
  });

  it('shows single presets as chips in the mobile bottom sheet', async () => {
    jest.spyOn(useIsMobileModule, 'useIsMobile').mockReturnValue(true);
    const onPresetChange = jest.fn();
    // The sheet animates in with pointer-events: none, which jsdom never finishes
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        maxDate={dayjs().add(10, 'day').toDate()}
        onPresetChange={onPresetChange}
      />,
    );

    await user.click(getByRole('combobox', { name: /Due date/i }));
    await waitFor(() => expect(getByRole('radio', { name: 'In 7 days' })).toBeInTheDocument());
    expect(getByRole('radio', { name: 'In 30 days' })).toBeDisabled();

    await user.click(getByRole('radio', { name: 'In 7 days' }));
    expect(onPresetChange).toHaveBeenLastCalledWith({ preset: 'In 7 days' });
    expect(getByRole('radio', { name: 'In 7 days' })).toBeChecked();
  });

  it('closes on a click of the day already held, when showFooterActions is false', async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    // A preset's date carries the time of day; re-picking the day on the calendar drops it
    const heldDate = dayjs().add(7, 'day').hour(14).toDate();
    const { getByRole, queryByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        defaultValue={heldDate}
        showFooterActions={false}
        onApply={onApply}
      />,
    );

    await openPicker(user, getByRole);
    await user.click(getByRole('button', { name: dayjs(heldDate).format('D MMMM YYYY') }));

    await waitFor(() => expect(queryByRole('listbox', { name: 'Select Presets' })).toBeNull());
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it('matches presets again when the value changes from outside', async () => {
    // e.g. a saved draft that loads after the form has mounted
    const DraftForm = (): React.ReactElement => {
      const [value, setValue] = React.useState<Date | null>(null);
      React.useEffect(() => {
        setValue(dayjs().add(1, 'day').toDate());
      }, []);
      return (
        <DatePicker
          label="Due date"
          selectionType="single"
          presets={singlePresets}
          value={value}
          onChange={(date) => setValue(date as Date | null)}
        />
      );
    };
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(<DraftForm />);

    await openPicker(user, getByRole);
    expect(getByRole('option', { name: 'Tomorrow' })).toHaveAttribute('aria-selected', 'true');
  });

  it('drops the matched preset when the value is cleared from outside', async () => {
    // e.g. a form reset that sets the value back to null
    const ResettableForm = (): React.ReactElement => {
      const [value, setValue] = React.useState<Date | null>(dayjs().add(1, 'day').toDate());
      return (
        <>
          <button type="button" onClick={() => setValue(null)}>
            Reset form
          </button>
          <DatePicker
            label="Due date"
            selectionType="single"
            presets={singlePresets}
            value={value}
            onChange={(date) => setValue(date as Date | null)}
          />
        </>
      );
    };
    const user = userEvent.setup();
    const { getByRole, queryByRole } = renderWithTheme(<ResettableForm />);

    await openPicker(user, getByRole);
    expect(getByRole('option', { name: 'Tomorrow' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(queryByRole('listbox', { name: 'Select Presets' })).toBeNull());

    await user.click(getByRole('button', { name: 'Reset form' }));
    await openPicker(user, getByRole);
    expect(getByRole('option', { name: 'Tomorrow' })).toHaveAttribute('aria-selected', 'false');
    expect(getByRole('option', { name: 'Custom' })).toHaveAttribute('aria-selected', 'true');
  });

  it('marks only the picked preset when two presets land on the same date', async () => {
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={[
          { label: 'Tomorrow', value: (date: Date) => dayjs(date).add(1, 'day').toDate() },
          { label: 'In 1 day', value: (date: Date) => dayjs(date).add(1, 'day').toDate() },
          { label: 'Custom', value: () => null },
        ]}
      />,
    );

    await openPicker(user, getByRole);
    await user.click(getByRole('option', { name: 'In 1 day' }));

    expect(getByRole('option', { name: 'In 1 day' })).toHaveAttribute('aria-selected', 'true');
    expect(getByRole('option', { name: 'Tomorrow' })).toHaveAttribute('aria-selected', 'false');
  });

  it('disables a preset whose date falls outside minDate / maxDate', async () => {
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        maxDate={dayjs().add(10, 'day').toDate()}
      />,
    );

    await openPicker(user, getByRole);
    expect(getByRole('option', { name: 'In 30 days' })).toBeDisabled();
    expect(getByRole('option', { name: 'In 7 days' })).not.toBeDisabled();
    expect(getByRole('option', { name: 'Custom' })).not.toBeDisabled();
  });
});

describe('<DatePicker /> displayFormat="compact" trailing date', () => {
  jest.setTimeout(15000);
  let cleanups: (() => void)[] = [];
  const afterThisTest = (cleanup: () => void): void => {
    cleanups.push(cleanup);
  };

  afterEach(() => {
    jest.restoreAllMocks();
    cleanups.forEach((cleanup) => cleanup());
    cleanups = [];
  });

  it('shows the preset label with the date as muted trailing text for a single date', () => {
    const date = dayjs().add(7, 'day').toDate();
    const { getByDisplayValue, getByText } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        defaultValue={date}
        displayFormat="compact"
      />,
    );

    expect(getByDisplayValue('In 7 days')).toBeInTheDocument();
    expect(getByText(humanize(date))).toBeInTheDocument();
  });

  it('links the trailing date to the field as its description, after the help text', () => {
    const date = dayjs().add(7, 'day').toDate();
    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        helpText="Counted from today"
        selectionType="single"
        presets={singlePresets}
        defaultValue={date}
        displayFormat="compact"
      />,
    );

    const field = getByRole('combobox', { name: /Due date/i });
    expect(field).toHaveAccessibleDescription(`Counted from today ${humanize(date)}`);
  });

  it('shows the date alone, with no trailing text, for a custom date', () => {
    const date = dayjs().add(9, 'day').toDate();
    const { getByDisplayValue, queryByTestId } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        defaultValue={date}
        displayFormat="compact"
      />,
    );

    expect(getByDisplayValue(humanize(date))).toBeInTheDocument();
    expect(queryByTestId('datepicker-trailing-date')).toBeNull();
  });

  it('shows the preset label with the dates as muted trailing text for a range', () => {
    const start = dayjs().subtract(7, 'day').toDate();
    const end = dayjs().toDate();
    const { getByDisplayValue, getByTestId } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="range"
        defaultValue={[start, end]}
        displayFormat="compact"
        presets={[
          {
            label: 'Past 7 days',
            value: (date: Date) => [dayjs(date).subtract(7, 'day').toDate(), date],
          },
          { label: 'Custom', value: () => [null, null] as DatesRangeValue },
        ]}
      />,
    );

    expect(getByDisplayValue('Past 7 days')).toBeInTheDocument();
    const trailing = getByTestId('datepicker-trailing-date');
    expect(trailing.textContent).toContain(dayjs(end).format('YYYY'));
    expect(trailing.textContent).toContain(dayjs(start).format('D'));
  });

  it('hides the visible trailing date when it does not fit beside the full label', () => {
    // 100px of text room while the date is shown, 180px once it is hidden
    jest
      .spyOn(trailingTextFit, 'getInputContentWidth')
      .mockImplementation(() =>
        document.querySelector('[data-testid="datepicker-trailing-date"]') ? 100 : 180,
      );
    // The label needs 120px: too wide to sit beside the date, fine on its own
    jest.spyOn(trailingTextFit, 'getTextWidth').mockImplementation(() => 120);

    const date = dayjs().add(7, 'day').toDate();
    const { getByDisplayValue, queryByTestId } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        defaultValue={date}
        displayFormat="compact"
      />,
    );

    expect(getByDisplayValue('In 7 days')).toBeInTheDocument();
    expect(queryByTestId('datepicker-trailing-date')).toBeNull();
  });

  it('keeps the date for screen readers when it does not fit beside the label', () => {
    jest
      .spyOn(trailingTextFit, 'getInputContentWidth')
      .mockImplementation(() =>
        document.querySelector('[data-testid="datepicker-trailing-date"]') ? 100 : 180,
      );
    jest.spyOn(trailingTextFit, 'getTextWidth').mockImplementation(() => 120);

    const date = dayjs().add(7, 'day').toDate();
    const { getByRole, queryByTestId, getByTestId } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        defaultValue={date}
        displayFormat="compact"
      />,
    );

    expect(queryByTestId('datepicker-trailing-date')).toBeNull();
    expect(getByTestId('datepicker-trailing-date-hidden')).toHaveTextContent(humanize(date));
    expect(getByRole('combobox', { name: /Due date/i })).toHaveAccessibleDescription(
      humanize(date),
    );
  });

  it('shows the trailing date again once the field is wide enough', () => {
    let roomWhenHidden = 180;
    let resizeCallback: (entries: unknown[]) => void = () => undefined;
    const resize = (): void => resizeCallback([{}]);
    const resizeObserverMock = global.ResizeObserver as jest.Mock;
    const defaultImplementation = resizeObserverMock.getMockImplementation();
    resizeObserverMock.mockImplementation((callback: (entries: unknown[]) => void) => {
      resizeCallback = callback;
      return { observe: jest.fn(), unobserve: jest.fn(), disconnect: jest.fn() };
    });
    afterThisTest(() => resizeObserverMock.mockImplementation(defaultImplementation));
    jest
      .spyOn(trailingTextFit, 'getInputContentWidth')
      .mockImplementation(() =>
        document.querySelector('[data-testid="datepicker-trailing-date"]')
          ? roomWhenHidden - 80
          : roomWhenHidden,
      );
    jest.spyOn(trailingTextFit, 'getTextWidth').mockImplementation(() => 120);

    const { queryByTestId } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        defaultValue={dayjs().add(7, 'day').toDate()}
        displayFormat="compact"
      />,
    );
    expect(queryByTestId('datepicker-trailing-date')).toBeNull();

    // Widen: 300px of room, 220px beside the date, enough for the 120px label
    roomWhenHidden = 300;
    act(() => resize());
    expect(queryByTestId('datepicker-trailing-date')).not.toBeNull();

    // Narrow again
    roomWhenHidden = 180;
    act(() => resize());
    expect(queryByTestId('datepicker-trailing-date')).toBeNull();
  });

  it('does not observe the field size when displayFormat is not compact', () => {
    const observe = jest.fn();
    const resizeObserverMock = global.ResizeObserver as jest.Mock;
    const defaultImplementation = resizeObserverMock.getMockImplementation();
    resizeObserverMock.mockImplementation(() => ({
      observe,
      unobserve: jest.fn(),
      disconnect: jest.fn(),
    }));
    afterThisTest(() => resizeObserverMock.mockImplementation(defaultImplementation));

    const { getByRole } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        defaultValue={dayjs().add(7, 'day').toDate()}
      />,
    );

    const input = getByRole('combobox', { name: /Due date/i });
    expect(observe).not.toHaveBeenCalledWith(input);
  });

  it('keeps the trailing date when it fits beside the full label', () => {
    jest
      .spyOn(trailingTextFit, 'getInputContentWidth')
      .mockImplementation(() =>
        document.querySelector('[data-testid="datepicker-trailing-date"]') ? 200 : 280,
      );
    jest.spyOn(trailingTextFit, 'getTextWidth').mockImplementation(() => 120);

    const date = dayjs().add(7, 'day').toDate();
    const { getByTestId } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="single"
        presets={singlePresets}
        defaultValue={date}
        displayFormat="compact"
      />,
    );

    expect(getByTestId('datepicker-trailing-date').textContent).toBe(humanize(date));
    // The fit was measured, not shown by default
    expect(trailingTextFit.getTextWidth).toHaveBeenCalledWith('In 7 days', expect.anything());
  });

  it('keeps the default range display unchanged: dates in the field, no trailing text', async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    const { getByRole, queryByTestId } = renderWithTheme(
      <DatePicker
        label="Due date"
        selectionType="range"
        onApply={onApply}
        presets={[
          {
            label: 'Past 7 days',
            value: (date: Date) => [dayjs(date).subtract(7, 'day').toDate(), date],
          },
          { label: 'Custom', value: () => [null, null] as DatesRangeValue },
        ]}
      />,
    );

    await user.click(getByRole('combobox', { name: /Due date/i }));
    await waitFor(() => expect(getByRole('listbox', { name: 'Select Presets' })).toBeVisible());
    await user.click(getByRole('option', { name: 'Past 7 days' }));
    await user.click(getByRole('button', { name: /Apply/i }));

    expect(onApply).toHaveBeenCalledTimes(1);
    const [start, end] = onApply.mock.calls[0][0];
    expect(humanize(start)).toBe(humanize(dayjs().subtract(7, 'day').toDate()));
    expect(humanize(end)).toBe(humanize(new Date()));
    expect(queryByTestId('datepicker-trailing-date')).toBeNull();
  });
});
