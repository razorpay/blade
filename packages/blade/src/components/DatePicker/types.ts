/* eslint-disable @typescript-eslint/no-explicit-any */
import type {
  DayOfWeek,
  DateValue,
  DatePickerProps as MantineDatePickerProps,
  DatesRangeValue,
} from '@mantine/dates';
import type { BaseInputProps } from '~components/Input/BaseInput';
import type { TextInputProps } from '~components/Input/TextInput';
import type { FormInputValidationProps } from '~components/Form';

type Level = 'month' | 'year' | 'decade';
type DateSelectionType = 'single' | 'range';
type PickerType = 'day' | 'month' | 'year';
type Preset<SelectionType extends DateSelectionType = 'range'> = {
  /**
   * Label for the preset. Labels must be unique within `presets`: the label is how the
   * selected preset is identified (see `preset` / `onPresetChange`).
   *
   * @example 'Last 7 days'
   */
  label: string;
  /**
   * Function that receives the current date and returns the preset's value: one date for
   * `selectionType="single"`, a range of dates for `selectionType="range"`.
   *
   * Return `null` (single) or `[null, null]` (range) to make the preset a "Custom" item, which is
   * marked when the selection does not match any other preset.
   *
   * @example with single selection
   * (date) => dayjs(date).add(7, 'day').toDate()
   *
   * @example with range selection
   * (date) => [dayjs(date).subtract(7, 'day').toDate(), date]
   */
  value: (date: Date) => SelectionType extends 'single' ? DateValue : DatesRangeValue;
};

type MantineInternalProps =
  | '__onDayMouseEnter'
  | '__onDayClick'
  | 'getDayProps'
  | 'getYearControlProps'
  | 'getMonthControlProps'
  | 'onMouseLeave';

type CalendarProps<SelectionType extends DateSelectionType> = Pick<
  MantineDatePickerProps<SelectionType extends 'single' ? 'default' : 'range'>,
  MantineInternalProps | 'value' | 'defaultValue' | 'onChange' | 'onMonthSelect' | 'onYearSelect'
> & {
  /**
   * Sets the selection mode of the calendar
   * @default 'single'
   */
  selectionType?: SelectionType;
  /**
   * Sets the picker type
   * @default 'date'
   */
  picker?: PickerType;
  /**
   * Sets the default picker type
   */
  defaultPicker?: PickerType;
  /**
   * Callback which fires when picker type changes
   */
  onPickerChange?: (picker: PickerType) => void;

  /**
   * Controlled month that the calendar renders, independent of the selected `value`.
   *
   * Useful when you want the calendar to open on a specific month without pre-selecting
   * a date — e.g. a "comparison" range picker that should default to the period
   * immediately preceding a primary range picker's selection.
   *
   * Falls back to the first date of `value`/`defaultValue` (or today) when not set.
   *
   * When `visibleMonth` is controlled, you must handle `onVisibleMonthChange` to keep
   * the prop in sync — otherwise calendar navigation will not work.
   *
   * @example
   * // Anchor a comparison picker to the month before the primary range's start
   * <DatePicker selectionType="range" visibleMonth={dayjs(primaryStart).subtract(1, 'month').toDate()} />
   */
  visibleMonth?: Date;
  /**
   * Uncontrolled variant of `visibleMonth`. Sets the initial month the calendar renders,
   * without pre-selecting a date.
   */
  defaultVisibleMonth?: Date;
  /**
   * Callback which fires when the rendered month changes, either via calendar
   * navigation (next/previous month, year, or decade) or when a date in a
   * different month is selected. Does not fire when the `visibleMonth` prop
   * is updated externally by the consumer.
   */
  onVisibleMonthChange?: (date: Date) => void;

  /**
   * Controlled isOpen state
   */
  isOpen?: boolean;
  /**
   * Uncontrolled isOpen state
   */
  defaultIsOpen?: boolean;
  /**
   * Callback which fires when isOpen state changes
   */
  onOpenChange?: ({ isOpen }: { isOpen: boolean }) => void;

  /**
   * Defines presets for the date picker. Rendered as a list beside the calendar on desktop and as
   * chips under the calendar on mobile, for both single and range selection.
   *
   * Preset labels must be unique.
   *
   * @example with single selection
   * [
   *   { label: 'In 7 days', value: (date) => dayjs(date).add(7, 'day').toDate() },
   *   { label: 'In a month', value: (date) => dayjs(date).add(1, 'month').toDate() },
   *   { label: 'Custom', value: () => null },
   * ]
   *
   * @example with range selection
   * [
   *   { label: 'Last 7 days', value: (date) => [dayjs(date).subtract(7, 'day').toDate(), date] },
   *   { label: 'Last month', value: (date) => [dayjs(date).subtract(1, 'month').toDate(), date] },
   * ]
   */
  presets?: Preset<SelectionType>[];
  /**
   * Label of the selected preset, for controlled usage.
   *
   * Use it to keep the picked preset (e.g. "In 30 days") alongside the date, so the preset still
   * shows as selected when the picker is reopened later, even if its date has moved on.
   * Requires unique preset labels.
   *
   * - `undefined`: uncontrolled. The selected preset is the one whose date matches the value.
   * - `null`: no preset was picked. The selected preset is matched from the date.
   * - a preset's label: that preset is shown as selected.
   *
   * Web only for now.
   */
  preset?: string | null;
  /**
   * Callback which fires when the selected preset changes. Receives `{ preset }`: the preset's
   * label when a preset is picked, and `null` when a date is picked on the calendar, typed or
   * cleared.
   *
   * Web only for now.
   */
  onPresetChange?: ({ preset }: { preset: string | null }) => void;
  /**
   * Sets the first day of the week in the calendar.
   *
   * 0-6 (0=Sunday, 1=Monday, etc.)
   * @default 1
   */
  firstDayOfWeek?: DayOfWeek;
  /**
   * Sets the minimum date that can be selected.
   */
  minDate?: Date;
  /**
   * Sets the maximum date that can be selected.
   */
  maxDate?: Date;
  /**
   * Disables dates that do not pass the function.
   */
  excludeDate?: (date: Date) => boolean;
  /**
   * Determines whether single date can be selected as range, applicable only when type="range"
   * @default false
   */
  allowSingleDateInRange?: boolean;

  /**
   * Callback which is called whenever the next button is clicked.
   *
   * @param date - The updated date.
   * @param type - The level of the calendar. ("month" | "year" | "decade")
   */
  onNext?: ({ date, type }: { date: Date; type: Level }) => void;
  /**
   * Callback which is called whenever the previous button is clicked.
   *
   * @param date - The updated date.
   * @param type - The level of the calendar. ("month" | "year" | "decade")
   */
  onPrevious?: ({ date, type }: { date: Date; type: Level }) => void;
  /**
   * Whether to show the footer with apply/cancel buttons
   * @default true
   */
  showFooterActions?: boolean;
  /**
   * Custom React element to render in the footer above/side of action buttons
   * Can be used to add custom content like informational text, links, or other components
   */
  footer?: React.ReactElement;
  /**
   * Override the BottomSheet / calendar popup header title.
   * Useful for i18n (defaults to "Select Date" / "Select Date Range").
   */
  headerLabel?: string;
  /**
   * Override the Apply button label in the calendar footer.
   * @default 'Apply'
   */
  applyLabel?: string;
  /**
   * Override the Cancel button label in the calendar footer.
   * @default 'Cancel'
   */
  cancelLabel?: string;
  /**
   * Controls how the selected date is displayed in the input field.
   *
   * - `compact`: Shows a short, readable value while the picker is closed:
   *   - With a preset selected, shows the preset label (e.g., "Last 7 days") followed by the date(s)
   *     it stands for as muted trailing text. The trailing date is shown whole or not at all: it
   *     hides when it does not fit beside the full label.
   *   - Otherwise shows a humanised date (e.g., "17 Nov 2026", "11-17 Nov 2026" or "28 Oct - 3 Nov 2026").
   *     This applies to the day picker (`format="DD/MM/YYYY"`) only, and works without presets.
   *   Applies to both single and range selection. The input switches back to the editable
   *   `DD/MM/YYYY` value while it is focused or open.
   *   On `FilterChipDatePicker`, the chip keeps the compact value even while open, and a selected
   *   preset shows its label only (no trailing date).
   * - `default`: Shows the actual date values (e.g., "11/11/2026 - 17/11/2026").
   *
   * @default 'default'
   */
  displayFormat?: 'compact' | 'default';
};

type DatePickerProps<Type extends DateSelectionType> = Omit<
  CalendarProps<Type>,
  MantineInternalProps
> &
  Omit<
    DatePickerCommonInputProps,
    | 'inputRef'
    | 'referenceProps'
    | 'labelPosition'
    | 'name'
    | 'successText'
    | 'errorText'
    | 'helpText'
  > & {
    /**
     * Sets the label for the input element.
     */
    label?: Type extends 'single' ? string : string | { start: string; end?: string };
    /**
     * Sets the HTML [name](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#htmlattrdefname) attribute on the input elements.
     * Can be used when submitting a form.
     *
     * @example 'date' | { start: 'start-date', end: 'end-date' }
     */
    name?: Type extends 'single' ? string : { start: string; end?: string };
    helpText?: Type extends 'single' ? string : string | { start: string; end?: string };
    errorText?: Type extends 'single' ? string : string | { start: string; end?: string };
    successText?: Type extends 'single' ? string : string | { start: string; end?: string };
    /**
     * Callback which fires when apply button is clicked
     */
    onApply?: Type extends 'single' ? (value: DateValue) => void : (value: DatesRangeValue) => void;
    labelPosition?: BaseInputProps['labelPosition'];
    /**
     * Sets the date format to be displayed in the input field.
     * @default 'DD/MM/YYYY'  if pickerType is 'month' then 'MMMM', 'YYYY' if pickerType is 'year'
     */
    format?: 'DD/MM/YYYY' | 'MMM' | 'MMMM' | 'YYYY';
    /**
     *  Placeholder text for the datepicker input , when no date is selected.
     * @default 'DD/MM/YYYY'  if pickerType is 'month' then 'MMMM', 'YYYY' if pickerType is 'year'
     */
    inputPlaceHolder?: string;
    /**
     * Decides whether to render a clear (cross) button on the input.
     *
     * For the regular `DatePicker` input this is the existing opt-in behaviour. For the filter-chip
     * variant (`FilterChipDatePicker`) the clear button is shown by default once a value is
     * selected; pass `showClearButton={false}` there for filters that must always hold a value
     * (e.g. a mandatory default date).
     *
     * @default true (filter-chip variant) / undefined (regular DatePicker input)
     */
    showClearButton?: boolean;
    /**
     * Event handler to handle the onClick event for clear button. Used when `showClearButton` is `true`
     */
    onClearButtonClick?: () => void;
  };

type DatePickerRangeInputProps = {
  selectionType: 'range';
  label?: string | { start: string; end?: string };
  name?: { start: string; end: string };
  successText?: string | { start: string; end?: string };
  errorText?: string | { start: string; end?: string };
  helpText?: string | { start: string; end?: string };
  date: [Date, Date];
};

type DatePickerSingleInputProps = {
  selectionType: 'single';
  label?: string;
  name?: string;
  successText?: string;
  errorText?: string;
  helpText?: string;
  date: Date;
};

type DatePickerCommonInputProps = {
  labelPosition?: BaseInputProps['labelPosition'];
  inputRef: React.Ref<any>;
  referenceProps: any;
} & Pick<
  TextInputProps,
  | 'size'
  | 'isRequired'
  | 'necessityIndicator'
  | 'autoFocus'
  | 'isDisabled'
  | 'accessibilityLabel'
  | 'labelSuffix'
  | 'labelTrailing'
> &
  FormInputValidationProps;

type DatePickerInputProps = DatePickerCommonInputProps &
  (DatePickerRangeInputProps | DatePickerSingleInputProps) & {
    format: string;
    placeholder?: string;
    setControlledValue?: (date: Date | null | [Date | null, Date | null]) => void;
    leadingDropdown?: React.ReactElement | null;
    selectedPreset?: DateValue | DatesRangeValue | null;
    excludeDate?: (date: Date) => boolean;
    minDate?: Date;
    maxDate?: Date;
    effectiveSelectionType?: 'single' | 'range' | null;
    /**
     * Decides whether to render a clear icon button
     */
    showClearButton?: boolean;
    /**
     * Event handler to handle the onClick event for clear button. Used when `showClearButton` is `true`
     */
    onClearButtonClick?: () => void;
    /*
     * The label of the currently selected preset to display when displayFormat is 'compact'.
     */
    selectedPresetLabel?: string | null;
  };

type DatePickerFilterChipProps = DatePickerInputProps;

type FilterChipDatePickerProps = Omit<DatePickerProps<'single' | 'range'>, 'label'> & {
  /**
   * Sets the label for the input element.
   */
  label: string;
  /**
   * Callback which fires when the clear (cross) button is clicked.
   *
   * Clearing also fires `onChange` with an empty value (`null` for single selection,
   * `[null, null]` for range). When the FilterChipDatePicker is controlled (a `value` is
   * provided), the chip cannot clear itself — you must reset `value` in response to
   * `onChange`/`onClearButtonClick`. In the uncontrolled case (only `defaultValue`), the chip
   * clears itself automatically.
   *
   * Tip: pass `showClearButton={false}` to hide the clear button for filters that must always
   * hold a value.
   */
  onClearButtonClick?: () => void;
};

type DateInputProps = BaseInputProps & {
  format?: string;
  date?: Date | null | [Date | null, Date | null];
  setControlledValue?: (date: Date | null | [Date | null, Date | null]) => void;
  leadingDropdown?: React.ReactElement;
  selectionType: 'single' | 'range';
  excludeDate?: (date: Date) => boolean;
  minDate?: Date;
  maxDate?: Date;
  effectiveSelectionType?: 'single' | 'range' | null;
  /**
   * Decides whether to render a clear icon button
   */
  showClearButton?: boolean;
  /**
   * Event handler to handle the onClick event for clear button. Used when `showClearButton` is `true`
   */
  onClearButtonClick?: () => void;
  /**
   * The label of the currently selected preset to display when displayFormat is 'compact'.
   */
  selectedPresetLabel?: string | null;
};

export type {
  CalendarProps,
  DatePickerProps,
  PickerType,
  DatesRangeValue,
  DateValue,
  DateSelectionType,
  DatePickerInputProps,
  DatePickerFilterChipProps,
  FilterChipDatePickerProps,
  DateInputProps,
};
