/* eslint-disable jsx-a11y/no-autofocus */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { DatesProvider } from '@mantine/dates';
import React from 'react';
import { FloatingFocusManager, FloatingPortal } from '@floating-ui/react';
import { useI18nContext } from '@razorpay/i18nify-react';
import { MantineProvider } from '@mantine/core';
import dayjs from 'dayjs';
import type {
  DatesRangeValue,
  DateValue,
  DatePickerProps,
  DateSelectionType,
  PickerType,
} from './types';
import { Calendar } from './Calendar.web';
import { CalendarFooter } from './CalendarFooter.web';
import { DatePickerInput } from './DateInput.web';
import { DatePickerFilterChip } from './FilterChipDatePicker/DatePickerFilterChip.web';
import { renderPresetDropdown } from './QuickSelection/renderPresetDropdown.web';
import { PresetSideBar } from './QuickSelection/PresetSideBar.web';
import { usePresetState } from './QuickSelection/usePresetState';
import type { AnyPreset } from './QuickSelection/types';
import { shiftTimezone } from './shiftTimezone';
import { useDatesState } from './useDatesState';
import { usePopup } from './usePopup';
import { convertIntlToDayjsLocale, loadScript } from './utils';
import { DatePickerProvider } from './DatePickerContext';
import BaseBox from '~components/Box/BaseBox';
import { useControllableState } from '~utils/useControllable';
import { getPopupBoxShadowString, useTheme } from '~utils';
import { useId } from '~utils/useId';
import { makeAccessible } from '~utils/makeAccessible';
import { useIsMobile } from '~utils/useIsMobile';
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetFooter,
  BottomSheetHeader,
} from '~components/BottomSheet';
import { logger } from '~utils/logger';
import type { StyledPropsBlade } from '~components/Box/styledProps';
import { getStyledProps } from '~components/Box/styledProps';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { componentZIndices } from '~utils/componentZIndices';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import type { DataAnalyticsAttribute } from '~utils/types';
import { fireNativeEvent } from '~utils/fireNativeEvent';
import { useListViewFilterContext } from '~components/ListView/ListViewFiltersContext.web';
import { useFilterChipGroupContext } from '~components/Dropdown/FilterChipGroupContext.web';

// `controlledValue` is rebuilt (via shiftTimezone) on every render when the picker is
// controlled, so its identity cannot be used to detect a selection change. This serialises
// the selection so it can be compared by content instead.
// It compares calendar days, not timestamps: when focus leaves the input (e.g. a click inside the
// open card), the input re-parses its text and writes back the same day at midnight. That is not
// a new selection, and must neither auto-close the card nor drop the picked preset.
const getSelectionKey = (value: DatesRangeValue | Date | null | undefined): string => {
  if (Array.isArray(value)) {
    return value.map((date) => (date ? date.toDateString() : 'null')).join('|');
  }
  return value ? value.toDateString() : 'null';
};

// Calendar dimensions for consistent layout
const CALENDAR_HEIGHTS = {
  // Height includes: Calendar grid (6 weeks * ~44px) + header (~48px) + footer actions (~64px) + padding
  // moved to auto since we are exposing footer slot
  DAY_PICKER_WITH_FOOTER: 'auto',
} as const;

const BaseDatePicker = <Type extends DateSelectionType = 'single'>({
  selectionType,
  allowSingleDateInRange,
  value,
  defaultValue,
  onChange,
  onApply,
  presets,
  preset,
  onPresetChange,
  isOpen,
  defaultIsOpen,
  onOpenChange,
  label,
  labelPosition = 'top',
  accessibilityLabel,
  errorText,
  helpText,
  isDisabled,
  isRequired,
  successText,
  validationState,
  size,
  autoFocus,
  necessityIndicator,
  name,
  defaultPicker = 'day',
  picker,
  onPickerChange,
  visibleMonth,
  defaultVisibleMonth,
  onVisibleMonthChange,
  zIndex = componentZIndices.popover,
  format = 'DD/MM/YYYY',
  inputPlaceHolder,
  inputElementType = 'datePickerInput',
  showClearButton,
  onClearButtonClick,
  labelSuffix,
  labelTrailing,
  showFooterActions = true,
  footer,
  displayFormat = 'default',
  ...props
}: DatePickerProps<Type> &
  StyledPropsBlade &
  DataAnalyticsAttribute & {
    inputElementType: 'chip' | 'datePickerInput';
  }): React.ReactElement => {
  const { i18nState } = useI18nContext();
  const _selectionType = selectionType ?? 'single';
  const { theme } = useTheme();
  const isSingle = _selectionType === 'single';
  const [_, forceRerender] = React.useReducer((x: number) => x + 1, 0);
  const [selectedPreset, setSelectedPreset] = React.useState<DateValue | DatesRangeValue | null>(
    null,
  );
  // Label of the preset the user picked. Kept as state (not only derived from the date) so that a
  // picked preset survives a reopen when controlled, and so that two presets landing on the same
  // date don't both look selected.
  const isPresetControlled = preset !== undefined;
  const [pickedPresetLabel, setPickedPresetLabel] = useControllableState<string | null>({
    value: preset,
    defaultValue: null,
    onChange: (label) => {
      onPresetChange?.({ preset: label });
    },
  });
  // Set while a preset (or a restored state) writes the value, so the value change isn't
  // mistaken for a manual calendar pick, which clears the picked preset.
  const isWritingPresetValue = React.useRef(false);
  // Set when a day (or a month / year in a month / year picker) is clicked on the calendar: always
  // a new selection, even when it lands on the day already held (e.g. re-picking it drops the
  // time of a preset's date).
  const isCalendarPick = React.useRef(false);
  // Selection key of the last calendar pick, until the value equals it. A parent may update
  // `value` a moment later than the click, so the auto-close waits for the picked value.
  const pendingPickKey = React.useRef<string | null>(null);
  const pickOnCalendar = (pick: () => void): void => {
    isCalendarPick.current = true;
    pick();
    isCalendarPick.current = false;
  };
  // Set when a day picker's header moves the date to another month or year: the date follows,
  // but it is not a pick, so the card stays open for a day to be chosen.
  const isCalendarNavigation = React.useRef(false);
  const pendingNavigationKey = React.useRef<string | null>(null);
  const navigateOnCalendar = (navigate: () => void): void => {
    isCalendarNavigation.current = true;
    navigate();
    isCalendarNavigation.current = false;
  };
  const referenceRef = React.useRef<HTMLButtonElement>(null);
  // Flag to apply preset selection after state updates (avoids stale values)
  const shouldApplyAfterPresetSelection = React.useRef(false);

  const [_picker, setPicker] = useControllableState<PickerType>({
    defaultValue: defaultPicker,
    value: picker,
    onChange: (picker) => {
      onPickerChange?.(picker);
    },
  });
  const finalFormat = React.useMemo(() => {
    if (format) {
      return format;
    }
    if (picker === 'month') {
      return 'MMMM';
    }
    if (picker === 'year') {
      return 'YYYY';
    }
    return 'DD/MM/YYYY';
  }, [format, picker]);

  const finalInputPlaceHolder = React.useMemo(() => {
    if (inputPlaceHolder) {
      return inputPlaceHolder;
    }
    if (picker === 'month') {
      return 'Month';
    }
    if (picker === 'year') {
      return 'Year';
    }
    return 'DD/MM/YYYY';
  }, [inputPlaceHolder, picker]);

  const {
    onDateChange,
    onRootMouseLeave,
    onHoveredDateChange,
    getControlProps,
    setPickedDate,
    controlledValue,
    setControlledValue,
    handleReset,
  } = useDatesState({
    level: _picker,
    type: isSingle ? 'default' : 'range',
    allowDeselect: false,
    allowSingleDateInRange,
    value,
    defaultValue,
    onChange: (date) => {
      onChange?.(date as never);
      fireNativeEvent(referenceRef, ['input']);
      // sync selected preset with value
      setSelectedPreset(date);
      pendingPickKey.current = isCalendarPick.current ? getSelectionKey(date as never) : null;
      pendingNavigationKey.current = isCalendarNavigation.current
        ? getSelectionKey(date as never)
        : null;
      const isNewSelection =
        isCalendarPick.current ||
        getSelectionKey(date as never) !== getSelectionKey(controlledValue);
      if (!isWritingPresetValue.current && isNewSelection) {
        // A date picked on the calendar, typed or cleared is not a preset pick
        setPickedPresetLabel(() => null);
      }
    },
  });
  const [oldValue, setOldValue] = React.useState<DatesRangeValue | null>(controlledValue);
  const [oldPresetLabel, setOldPresetLabel] = React.useState<string | null>(pickedPresetLabel);
  const lastSelectionKey = React.useRef(getSelectionKey(controlledValue));

  // Sync selectedPreset with controlledValue, so presets are matched against the initial value and
  // against a value the consumer changes later (e.g. a draft loaded after mount, or a form reset
  // that clears it to null)
  const controlledSelectionKey = getSelectionKey(controlledValue);
  React.useEffect(() => {
    setSelectedPreset((controlledValue ?? null) as DateValue | DatesRangeValue | null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlledSelectionKey]);

  const [controllableIsOpen, controllableSetIsOpen] = useControllableState({
    value: isOpen,
    defaultValue: defaultIsOpen,
    onChange: (isOpen) => {
      onOpenChange?.({ isOpen });
      // we need to update old value everytime datepicker is opened or closed
      setOldValue(controlledValue);
      setOldPresetLabel(pickedPresetLabel);
      setPicker(() => defaultPicker);
    },
  });

  const currentDate = shiftTimezone('add', new Date());

  // Use the hook to get the calculated preset values
  const {
    presetStates,
    selectedPresetLabel,
    effectiveSelectionType,
    displayFormat: effectiveDisplayFormat,
  } = usePresetState({
    presets: (presets || []) as AnyPreset[],
    selectedPreset,
    currentDate,
    displayFormat,
    selectionType: _selectionType,
    pickedPresetLabel,
    isPresetControlled,
    minDate: props.minDate,
    maxDate: props.maxDate,
    excludeDate: props.excludeDate,
  });
  const hasBothDatesSelected = controlledValue?.[0] && controlledValue?.[1];
  const { listViewSelectedFilters, setListViewSelectedFilters } = useListViewFilterContext();
  const {
    clearFilterCallbackTriggerer,
    setFilterChipGroupSelectedFilters,
  } = useFilterChipGroupContext();
  let applyButtonDisabled = !hasBothDatesSelected;
  if (isSingle) {
    applyButtonDisabled = !Boolean(controlledValue);
  }

  const close = React.useCallback(() => {
    controllableSetIsOpen(() => false);
  }, [controllableSetIsOpen]);

  // Shared helper: dedupe-add the chip label to the filter-chip-group context.
  const updateSelectedFilters = React.useCallback(() => {
    setFilterChipGroupSelectedFilters((prev: string[]) =>
      prev.includes(label as string) ? prev : [...prev, label as string],
    );
  }, [setFilterChipGroupSelectedFilters, label]);

  // Shared helper: store the current controlledValue into the ListView filter context.
  const storeSelectedFiltersAndValueInListViewContext = React.useCallback(() => {
    setListViewSelectedFilters((prev) => {
      if (isSingle) {
        return { ...prev, [label as string]: [controlledValue as string] };
      }
      return { ...prev, [label as string]: controlledValue as string[] };
    });
  }, [setListViewSelectedFilters, label, isSingle, controlledValue]);

  const handleApply = (): void => {
    if (isSingle) {
      onChange?.(controlledValue);
      fireNativeEvent(referenceRef, ['change']);
      setOldValue(controlledValue);
      setOldPresetLabel(pickedPresetLabel);
      onApply?.(controlledValue);
      close();
      storeSelectedFiltersAndValueInListViewContext();
      updateSelectedFilters();
      return;
    }
    // only apply if both dates are selected
    if (hasBothDatesSelected) {
      onChange?.(controlledValue);
      fireNativeEvent(referenceRef, ['change']);
      setOldValue(controlledValue);
      setOldPresetLabel(pickedPresetLabel);
      onApply?.(controlledValue);
      close();
    }

    storeSelectedFiltersAndValueInListViewContext();
    updateSelectedFilters();
  };

  // Apply preset selection after state updates to avoid stale values.
  // Also auto-close (without re-firing onChange) when showFooterActions=false
  // and the selection is complete — this is the chip/filter mode behaviour where
  // selecting a date range is itself the confirmation.
  React.useEffect(() => {
    const previousSelectionKey = lastSelectionKey.current;
    const currentSelectionKey = getSelectionKey(controlledValue);
    lastSelectionKey.current = currentSelectionKey;

    if (shouldApplyAfterPresetSelection.current) {
      shouldApplyAfterPresetSelection.current = false;
      handleApply();
      return;
    }

    // A month or year chosen from a day picker's header moved the date: not a pick, keep it open
    const isNavigationLanded =
      pendingNavigationKey.current !== null && pendingNavigationKey.current === currentSelectionKey;
    if (isNavigationLanded || currentSelectionKey !== previousSelectionKey) {
      pendingNavigationKey.current = null;
    }
    if (isNavigationLanded) {
      return;
    }

    // Bail out when the selection did not actually change, otherwise reopening a picker that
    // already holds a complete selection would auto-close it right away. A calendar click is
    // a pick even on the day already held, but only once the value equals the clicked date:
    // until a parent that updates `value` late catches up, the old value must not be applied.
    const isPickLanded = pendingPickKey.current === currentSelectionKey;
    if (isPickLanded || currentSelectionKey !== previousSelectionKey) {
      pendingPickKey.current = null;
    }
    if (currentSelectionKey === previousSelectionKey && !isPickLanded) {
      return;
    }

    if (!showFooterActions && controllableIsOpen) {
      const isComplete = isSingle
        ? Boolean(controlledValue)
        : Boolean(
            (controlledValue as DatesRangeValue)?.[0] && (controlledValue as DatesRangeValue)?.[1],
          );

      if (isComplete) {
        setOldValue(controlledValue);
        setOldPresetLabel(pickedPresetLabel);
        fireNativeEvent(referenceRef, ['change']);
        onApply?.(controlledValue as never);
        storeSelectedFiltersAndValueInListViewContext();
        updateSelectedFilters();
        close();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlledValue]);

  // Writes a value without it counting as a manual pick (which would clear the picked preset)
  const writeValueKeepingPreset = (next: DatesRangeValue | null): void => {
    isWritingPresetValue.current = true;
    setControlledValue(next);
    isWritingPresetValue.current = false;
  };

  // Writes a preset's value and remembers which preset was picked
  const applyPreset = (selected: AnyPreset): void => {
    const presetValue = selected.value(currentDate) ?? (isSingle ? null : [null, null]);
    writeValueKeepingPreset(presetValue as DatesRangeValue);
    setSelectedPreset(presetValue);
    setPickedPresetLabel(() => selected.label);
  };

  const isCustomPreset = (selected: AnyPreset): boolean =>
    Boolean(presetStates.find((state) => state.preset.label === selected.label)?.isCustomType);

  const handleCancel = (): void => {
    writeValueKeepingPreset(oldValue);
    setPickedPresetLabel(() => oldPresetLabel);
    fireNativeEvent(referenceRef, ['change']);
    setPickedDate(null);
    close();
  };

  const handleClear = (): void => {
    fireNativeEvent(referenceRef, ['change']);
    // Not counted as a manual change, so a picked preset is cleared once, just below
    isWritingPresetValue.current = true;
    handleReset();
    isWritingPresetValue.current = false;
    setSelectedPreset(null);
    setPickedPresetLabel(() => null);
    close();
    setFilterChipGroupSelectedFilters((prev: string[]) =>
      prev.filter((filter) => filter !== label),
    );

    setListViewSelectedFilters((prev) => {
      const { [label as string]: _, ...rest } = prev;
      return rest;
    });
    onClearButtonClick?.();
  };

  React.useEffect(() => {
    if (listViewSelectedFilters[label as string]) {
      // Restoring a saved filter is not a new pick: keep a controlled preset
      writeValueKeepingPreset(
        (listViewSelectedFilters[
          label as keyof typeof listViewSelectedFilters
        ] as unknown) as DatesRangeValue,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (clearFilterCallbackTriggerer) {
      handleClear();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearFilterCallbackTriggerer]);

  const isMobile = useIsMobile();
  const titleId = useId('datepicker-title');
  const { colorScheme } = useTheme();
  const {
    context,
    refs,
    isMounted,
    floatingStyles,
    animationStyles,
    getReferenceProps,
    getFloatingProps,
  } = usePopup({
    enabled: !isMobile,
    placement: 'bottom-start',
    open: controllableIsOpen,
    onOpenChange: (isOpen, _, reason) => {
      controllableSetIsOpen(() => isOpen);
      if (reason === 'escape-key') {
        handleCancel();
      }
    },
    referenceRef,
    crossAxisOffset: -28,
  });

  const shouldRenderPresets = !isMobile;

  // MOBILE: Blur input when bottom sheet opens to prevent keyboard + sheet overlap
  // Use setTimeout(0) instead of requestAnimationFrame: BottomSheet captures document.activeElement
  // on open for focus restoration. Deferring blur to next macrotask ensures BottomSheet first
  // snapshots the focused input, then we blur to hide keyboard. On close, focus auto-restores.
  React.useEffect(() => {
    if (isMobile && controllableIsOpen) {
      const refEl = (refs.reference?.current as unknown) as { blur?: () => void } | null;
      if (refEl?.blur) {
        setTimeout(() => {
          refEl.blur?.();
        }, 0);
      }
    }
  }, [isMobile, controllableIsOpen, refs.reference]);

  const content = (
    <>
      {shouldRenderPresets ? (
        <PresetSideBar
          onSelection={(selected) => {
            applyPreset(selected);
            // Mirror leadingDropdown behaviour: trigger handleApply after state update
            // Only auto-apply when footer actions are hidden (showFooterActions={false}).
            // When showFooterActions=true (default), the user must click "Apply" manually
            // after selecting a preset from the sidebar.
            // Custom has no date to apply: the card stays open so a day can be picked.
            if (!showFooterActions && !isCustomPreset(selected)) {
              shouldApplyAfterPresetSelection.current = true;
            }
          }}
          presetStates={presetStates}
        />
      ) : null}
      <BaseBox
        width="100%"
        display="flex"
        flexDirection="column"
        /* We only need to set height for day picker, for year picker
         or month it should be auto. */
        height={
          _picker === 'day' && showFooterActions ? CALENDAR_HEIGHTS.DAY_PICKER_WITH_FOOTER : 'auto'
        }
        justifyContent="space-between"
      >
        <BaseBox padding={{ m: 'spacing.6', s: 'spacing.0' }}>
          <Calendar
            {...props}
            selectionType={_selectionType}
            defaultValue={defaultValue}
            visibleMonth={visibleMonth}
            defaultVisibleMonth={defaultVisibleMonth}
            onVisibleMonthChange={onVisibleMonthChange}
            onMouseLeave={onRootMouseLeave}
            __onDayMouseEnter={(_event, date) => {
              onHoveredDateChange(date);
            }}
            __onDayClick={(_event, date) => {
              pickOnCalendar(() => onDateChange(date, 'day'));
            }}
            getMonthControlProps={(date) => {
              return getControlProps(date);
            }}
            getYearControlProps={(date) => {
              return getControlProps(date);
            }}
            getDayProps={(date) => {
              return getControlProps(date);
            }}
            onMonthSelect={(date) => {
              props?.onMonthSelect?.(date);
              if ((picker ?? defaultPicker) === 'month') {
                pickOnCalendar(() => onDateChange(date, 'month'));
              } else {
                // Moves the date with the month, but isn't a pick: keep the card open
                navigateOnCalendar(() => onDateChange(date, 'month'));
              }
            }}
            onYearSelect={(date) => {
              props?.onYearSelect?.(date);
              if ((picker ?? defaultPicker) === 'year') {
                pickOnCalendar(() => onDateChange(date, 'year'));
              } else {
                // Moves the date with the year, but isn't a pick: keep the card open
                navigateOnCalendar(() => onDateChange(date, 'year'));
              }
            }}
            onNext={(data) => {
              props?.onNext?.(data);
              forceRerender();
            }}
            onPrevious={(data) => {
              props?.onPrevious?.(data);
              forceRerender();
            }}
            picker={_picker}
            showLevelChangeLink={!picker}
            onPickerChange={(picker) => {
              setPicker(() => picker);
              forceRerender();
            }}
            selectedValue={controlledValue}
          />
        </BaseBox>
        {showFooterActions &&
          (isMobile ? null : (
            <CalendarFooter
              isButtonDisabled={applyButtonDisabled}
              onApply={handleApply}
              onCancel={handleCancel}
              footer={footer}
              selectionType={_selectionType}
            />
          ))}
      </BaseBox>
    </>
  );

  const dateProviderValue = React.useMemo(() => {
    const locale = convertIntlToDayjsLocale(i18nState?.locale ?? 'en-IN');
    return {
      locale,
    };
  }, [i18nState?.locale]);

  // Dynamically load dayjs locales
  React.useLayoutEffect(() => {
    try {
      const locale = convertIntlToDayjsLocale(i18nState?.locale ?? 'en-IN');
      // dayjs needs to be loaded into window so that once the locale is loaded it can be parsed
      if (!(window as any).dayjs) {
        (window as any).dayjs = dayjs;
      }
      loadScript(`https://cdn.jsdelivr.net/npm/dayjs@1/locale/${locale}.js`, () => {
        forceRerender();
      });
    } catch (e: unknown) {
      logger({ type: 'warn', message: 'Failed to load dayjs locale' });
    }
  }, [i18nState?.locale]);

  return (
    <MantineProvider>
      <DatesProvider settings={dateProviderValue}>
        <DatePickerProvider isDatePickerBodyOpen={controllableIsOpen} displayFormat={displayFormat}>
          <BaseBox
            width={inputElementType === 'chip' ? 'fit-content' : '100%'}
            {...getStyledProps(props)}
            {...metaAttribute({ name: MetaConstants.DatePicker })}
          >
            {inputElementType === 'chip' ? (
              <DatePickerFilterChip
                selectionType={_selectionType}
                date={controlledValue}
                ref={referenceRef}
                inputRef={refs.reference}
                referenceProps={getReferenceProps()}
                name={name as never}
                label={label as never}
                labelPosition={labelPosition}
                accessibilityLabel={accessibilityLabel}
                size={size}
                errorText={errorText as never}
                helpText={helpText as never}
                successText={successText as never}
                isDisabled={isDisabled}
                isRequired={isRequired}
                validationState={validationState}
                autoFocus={autoFocus}
                necessityIndicator={necessityIndicator}
                format={finalFormat}
                placeholder={finalInputPlaceHolder}
                // Chips show the clear (cross) button by default when a value is selected.
                // Consumers can pass `showClearButton={false}` for filters that must always
                // hold a value (e.g. a mandatory default date). The `?? true` default lives here
                // (on the chip path) rather than at destructuring so the regular, non-chip
                // DatePickerInput keeps its original `undefined` default and is unaffected.
                showClearButton={showClearButton ?? true}
                onClearButtonChange={handleClear}
                // Effective Selection type should only be used for selectionType 'range'
                effectiveSelectionType={isSingle ? selectionType : effectiveSelectionType}
                // Pass through preset state for showing label instead of date when displayFormat is 'compact'
                selectedPresetLabel={selectedPresetLabel}
                {...makeAnalyticsAttribute(props)}
              />
            ) : (
              <DatePickerInput
                selectionType={_selectionType}
                date={controlledValue}
                ref={referenceRef}
                inputRef={refs.reference}
                referenceProps={getReferenceProps()}
                name={name as never}
                label={label as never}
                labelPosition={labelPosition}
                accessibilityLabel={accessibilityLabel}
                size={size}
                errorText={errorText as never}
                helpText={helpText as never}
                successText={successText as never}
                isDisabled={isDisabled}
                isRequired={isRequired}
                validationState={validationState}
                autoFocus={autoFocus}
                necessityIndicator={necessityIndicator}
                format={finalFormat}
                placeholder={finalInputPlaceHolder}
                labelSuffix={labelSuffix}
                labelTrailing={labelTrailing}
                setControlledValue={setControlledValue}
                selectedPreset={selectedPreset}
                excludeDate={props.excludeDate}
                minDate={props.minDate}
                maxDate={props.maxDate}
                showClearButton={showClearButton}
                onClearButtonClick={handleClear}
                // Effective Selection type should only be use for selectionType 'range'
                effectiveSelectionType={isSingle ? selectionType : effectiveSelectionType}
                // Pass through preset state for showing label instead of date
                selectedPresetLabel={selectedPresetLabel}
                leadingDropdown={
                  presets && !isSingle && hasBothDatesSelected
                    ? renderPresetDropdown({
                        onSelection: (selected) => {
                          applyPreset(selected);
                          shouldApplyAfterPresetSelection.current = true;
                        },
                        onOpenCalendar: () => {
                          controllableSetIsOpen(() => true);
                        },
                        presetStates,
                        selectedPresetLabel,
                      })
                    : undefined
                }
                {...makeAnalyticsAttribute(props)}
              />
            )}
            {isMobile ? (
              <BottomSheet
                snapPoints={[0.9, 0.9, 1]}
                isOpen={controllableIsOpen}
                onDismiss={() => {
                  handleCancel();
                }}
              >
                <BottomSheetHeader title={isSingle ? 'Select Date' : 'Select Date Range'} />
                <BottomSheetBody>
                  {content}
                  {presets && (
                    <PresetSideBar
                      isMobile
                      presetStates={presetStates}
                      onSelection={(selected) => {
                        // A preset on the date(s) already held changes nothing, so the auto-close
                        // would not see it: apply it here, as the desktop list does
                        const isSameSelection =
                          getSelectionKey(selected.value(currentDate) as never) ===
                          getSelectionKey(controlledValue);
                        applyPreset(selected);
                        if (!showFooterActions && isSameSelection && !isCustomPreset(selected)) {
                          shouldApplyAfterPresetSelection.current = true;
                        }
                      }}
                    />
                  )}
                </BottomSheetBody>
                {showFooterActions && (
                  <BottomSheetFooter>
                    <CalendarFooter
                      onCancel={handleCancel}
                      onApply={handleApply}
                      footer={footer}
                      selectionType={_selectionType}
                    />
                  </BottomSheetFooter>
                )}
              </BottomSheet>
            ) : (
              isMounted && (
                <FloatingPortal>
                  <FloatingFocusManager
                    initialFocus={-1}
                    context={context}
                    guards={true}
                    order={['reference', 'content']}
                    // Don't return focus to input when displayFormat is compact and a preset is selected
                    // This prevents the input from switching from preset label to date display
                    returnFocus={effectiveDisplayFormat !== 'compact'}
                  >
                    <BaseBox
                      ref={refs.setFloating}
                      style={floatingStyles}
                      zIndex={zIndex}
                      {...getFloatingProps()}
                      {...makeAccessible({ labelledBy: titleId })}
                    >
                      <BaseBox
                        display="flex"
                        flexDirection="row"
                        borderRadius="medium"
                        overflow="hidden"
                        minWidth="320px"
                        border="none"
                        backgroundColor="popup.background.gray.moderate"
                        style={{
                          ...animationStyles,
                          boxShadow: getPopupBoxShadowString(theme, colorScheme),
                          backdropFilter: `blur(${theme.backdropBlur.high}px)`,
                        }}
                      >
                        {content}
                      </BaseBox>
                    </BaseBox>
                  </FloatingFocusManager>
                </FloatingPortal>
              )
            )}
          </BaseBox>
        </DatePickerProvider>
      </DatesProvider>
    </MantineProvider>
  );
};

export { BaseDatePicker };
