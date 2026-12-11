import type { DatesRangeValue, DateValue } from '../types';

/**
 * A preset of either selection type, as used internally.
 * Single presets return one date (or `null` for Custom), range presets return two.
 */
type AnyPreset = {
  label: string;
  value: (date: Date) => DateValue | DatesRangeValue;
};
type presets = AnyPreset[] | undefined;
type PresetValue = DateValue | DatesRangeValue;
type selectedPreset = PresetValue | null;

type renderPresetDropdownProps = {
  onSelection: (preset: AnyPreset) => void;
  onOpenCalendar?: () => void;
  presetStates: PresetState[];
  selectedPresetLabel: string | null;
};

type PresetState = {
  preset: AnyPreset;
  value: PresetValue | null;
  isSelected: boolean;
  isCustomType: boolean;
  /**
   * True when the preset's date can't be selected (outside minDate / maxDate, or excluded)
   */
  isDisabled: boolean;
};

type PresetContextValue = {
  presetStates: PresetState[];
  selectedPresetIndex: number | null;
  selectedPresetLabel: string | null;
  isCustomSelected: boolean;
  effectiveSelectionType: 'single' | 'range' | null;
};

type PresetSideBarProps = {
  isMobile?: boolean;
  onSelection: (preset: AnyPreset) => void;
  presetStates: PresetState[];
};

type UsePresetStateProps = {
  presets: presets;
  selectedPreset: selectedPreset;
  currentDate: Date;
  /**
   * Controls how the selected date is displayed in the input field.
   * - `compact`: Shows the preset label (plus the date as trailing text) instead of the dates.
   * - `default`: Shows the actual date values in the input field.
   */
  displayFormat?: 'compact' | 'default';
  /**
   * @default 'range'
   */
  selectionType?: 'single' | 'range';
  /**
   * Label of the preset the user picked (or the consumer passed as `preset`), if any.
   */
  pickedPresetLabel?: string | null;
  /**
   * Whether `pickedPresetLabel` is controlled by the consumer. A controlled label is shown as
   * selected even when the date no longer matches the preset (e.g. a draft reopened days later).
   * An uncontrolled label only decides between presets that land on the same date.
   */
  isPresetControlled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  excludeDate?: (date: Date) => boolean;
};

type UsePresetStateReturn = {
  presetStates: PresetState[];
  selectedPresetIndex: number | null;
  selectedPresetLabel: string | null;
  isCustomSelected: boolean;
  effectiveSelectionType: 'single' | 'range' | null;
  displayFormat: 'compact' | 'default';
};

export type {
  AnyPreset,
  presets,
  PresetValue,
  selectedPreset,
  renderPresetDropdownProps,
  PresetState,
  PresetContextValue,
  PresetSideBarProps,
  UsePresetStateProps,
  UsePresetStateReturn,
};
