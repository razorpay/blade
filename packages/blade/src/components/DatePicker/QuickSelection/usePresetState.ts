import { useMemo } from 'react';
import { isCustomPresetValue, isDateUnavailable, isSamePreset } from './utils';
import type { PresetState, UsePresetStateProps, UsePresetStateReturn } from './types';

export const usePresetState = ({
  presets,
  selectedPreset,
  currentDate,
  displayFormat = 'default',
  selectionType = 'range',
  pickedPresetLabel,
  isPresetControlled = false,
  minDate,
  maxDate,
  excludeDate,
}: UsePresetStateProps): UsePresetStateReturn => {
  return useMemo(() => {
    // No presets provided → return empty state
    if (!presets) {
      return {
        presetStates: [],
        selectedPresetIndex: null,
        selectedPresetLabel: null,
        isCustomSelected: false,
        effectiveSelectionType: null, // Default when no presets
        displayFormat: 'default',
      };
    }

    const isSingle = selectionType === 'single';

    // STEP 1: Calculate each preset's value and type
    // Example (range): "Last 7 days" → [2024-01-01, 2024-01-08], isCustomType: false
    // Example (single): "In 7 days" → 2024-01-15, isCustomType: false
    // Example: "Custom" → [null, null] or null, isCustomType: true
    const presetStates: PresetState[] = presets.map((preset) => {
      const presetValue = preset.value(currentDate) ?? null;
      const isCustomType = isCustomPresetValue(presetValue, selectionType);
      const isDisabled =
        isSingle &&
        presetValue instanceof Date &&
        isDateUnavailable(presetValue, { minDate, maxDate, excludeDate });

      return {
        preset, // Original preset object { label: "Last 7 days", value: fn }
        value: presetValue,
        isSelected: false, // ⏳ Will calculate this next
        isCustomType, // true = Custom preset, false = Defined preset
        isDisabled,
      };
    });

    // STEP 2: Figure out which preset is currently selected
    let selectedPresetIndex: number | null = null;
    let isCustomSelected = false;

    // 2a. A picked preset label wins. When controlled, it is kept even if the date has moved on
    // (e.g. "In 30 days" picked on Monday and reopened on Thursday). When uncontrolled, it only
    // decides between presets that land on the same date as the selection.
    const pickedIndex =
      pickedPresetLabel != null
        ? presetStates.findIndex((state) => state.preset.label === pickedPresetLabel)
        : -1;
    const isPickedPresetValid =
      pickedIndex !== -1 &&
      (isPresetControlled ||
        (presetStates[pickedIndex].isCustomType
          ? !selectedPreset
          : isSamePreset(selectedPreset, presetStates[pickedIndex].value)));

    if (isPickedPresetValid) {
      selectedPresetIndex = pickedIndex;
      isCustomSelected = presetStates[pickedIndex].isCustomType;
    } else if (!selectedPreset) {
      // No dates selected → find and select "Custom" preset by default
      selectedPresetIndex = presetStates.findIndex((state) => state.isCustomType);
      isCustomSelected = selectedPresetIndex !== -1;
    } else {
      // User has selected dates → see if they match any defined preset
      selectedPresetIndex = presetStates.findIndex(
        (state) => !state.isCustomType && isSamePreset(selectedPreset, state.value),
      );

      if (selectedPresetIndex === -1) {
        // No match found → user made custom selection → select "Custom" preset
        selectedPresetIndex = presetStates.findIndex((state) => state.isCustomType);
        isCustomSelected = true;
      }
    }

    // STEP 3: Mark the selected preset as selected
    if (selectedPresetIndex !== -1) {
      presetStates[selectedPresetIndex].isSelected = true;
    }

    // STEP 4: Get the label for display
    // A custom selection has no meaningful label to display in place of the actual dates
    // (e.g. "Custom"), so we return null and let consumers fall back to the date.
    const selectedPresetLabel =
      selectedPresetIndex !== -1 && !presetStates[selectedPresetIndex].isCustomType
        ? presetStates[selectedPresetIndex].preset.label
        : null;

    // STEP 5: Calculate effective selection type based on selected preset
    // If a range preset returns a same-day range (like "Today"), display it as a single date
    let effectiveSelectionType: 'single' | 'range' = isSingle ? 'single' : 'range';

    if (!isSingle && selectedPresetIndex !== -1) {
      const selectedRange = presetStates[selectedPresetIndex].value as
        | [Date | null, Date | null]
        | null;

      if (
        selectedRange?.[0] &&
        selectedRange?.[1] &&
        selectedRange[0].toDateString() === selectedRange[1].toDateString()
      ) {
        effectiveSelectionType = 'single'; // Same day = display as single
      }
    }

    // When displayFormat is 'compact', show the preset label instead of dates.
    // Custom selections are excluded since they display the actual date(s), not a label.
    const effectiveDisplayFormat: 'compact' | 'default' =
      selectedPresetIndex !== -1 &&
      !presetStates[selectedPresetIndex].isCustomType &&
      displayFormat === 'compact'
        ? 'compact'
        : 'default';

    return {
      presetStates,
      selectedPresetIndex,
      selectedPresetLabel,
      isCustomSelected,
      effectiveSelectionType,
      displayFormat: effectiveDisplayFormat,
    };
  }, [
    presets,
    selectedPreset,
    currentDate,
    displayFormat,
    selectionType,
    pickedPresetLabel,
    isPresetControlled,
    minDate,
    maxDate,
    excludeDate,
  ]);
};
