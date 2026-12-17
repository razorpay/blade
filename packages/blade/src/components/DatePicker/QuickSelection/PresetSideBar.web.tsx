import React from 'react';
import type { PresetSideBarProps } from './types';
import { QuickSelectionItem } from './QuickSelectionItem.web';
import { Box } from '~components/Box';
import BaseBox from '~components/Box/BaseBox';
import { Chip, ChipGroup } from '~components/Chip';
import { Divider } from '~components/Divider';
import { size } from '~tokens/global';
import { makeSpace } from '~utils';
import { makeAccessible } from '~utils/makeAccessible';
import { useIsomorphicLayoutEffect } from '~utils/useIsomorphicLayoutEffect';

// Scrolls the list (never the page) just enough to show the selected preset in full, e.g. a
// "Custom" at the end of a list taller than the calendar
const scrollSelectedIntoView = (list: HTMLElement | null): void => {
  const item = list?.querySelector<HTMLElement>('[aria-selected="true"]');
  if (!list || !item) return;
  const listTop = list.getBoundingClientRect().top;
  const itemRect = item.getBoundingClientRect();
  const top = itemRect.top - listTop + list.scrollTop;
  const bottom = itemRect.bottom - listTop + list.scrollTop;
  const paddingBottom = parseFloat(getComputedStyle(list).paddingBottom) || 0;
  if (bottom + paddingBottom > list.scrollTop + list.clientHeight) {
    list.scrollTop = bottom + paddingBottom - list.clientHeight;
  } else if (top < list.scrollTop) {
    list.scrollTop = top;
  }
};

const PresetSideBar = ({
  onSelection,
  isMobile,
  presetStates,
}: PresetSideBarProps): React.ReactElement => {
  const listRef = React.useRef<HTMLDivElement>(null);
  const selectedLabel = presetStates.find((state) => state.isSelected)?.preset.label;
  useIsomorphicLayoutEffect(() => {
    if (!isMobile) scrollSelectedIntoView(listRef.current);
  }, [isMobile, selectedLabel]);

  if (presetStates.length === 0) return <></>;

  if (isMobile) {
    return (
      <Box>
        <Divider marginTop="spacing.4" />
        <ChipGroup
          marginTop="spacing.7"
          size="small"
          selectionType="single"
          accessibilityLabel="Select Presets"
          value={selectedLabel ?? ''}
          onChange={({ values }) => {
            const selectedPreset = presetStates.find((state) => state.preset.label === values[0]);
            if (selectedPreset) {
              onSelection(selectedPreset.preset);
            }
          }}
        >
          {presetStates.map(({ preset, isDisabled }, index) => {
            return (
              <Chip
                value={preset.label}
                key={index}
                isDisabled={isDisabled}
                data-analytics-name={preset.label}
              >
                {preset.label}
              </Chip>
            );
          })}
        </ChipGroup>
      </Box>
    );
  }

  return (
    // The column takes no part in the card's height: it fills the height the calendar sets
    // and scrolls inside it, so a long list of presets never makes the card taller.
    <BaseBox
      position="relative"
      flexShrink={0}
      minWidth={makeSpace(size[160])}
      backgroundColor="interactive.background.gray.default"
      borderRightColor="surface.border.gray.muted"
      borderRightStyle="solid"
      borderRightWidth="thin"
    >
      <BaseBox
        ref={listRef}
        position="absolute"
        top="spacing.0"
        bottom="spacing.0"
        left="spacing.0"
        right="spacing.0"
        overflowY="auto"
        paddingY="spacing.6"
        paddingX="spacing.5"
        display="flex"
        flexDirection="column"
        gap="spacing.1"
        {...makeAccessible({ role: 'listbox', label: 'Select Presets' })}
      >
        {presetStates.map(({ preset, isSelected, isDisabled }, index) => {
          return (
            <QuickSelectionItem
              key={index}
              isSelected={isSelected}
              isDisabled={isDisabled}
              onClick={() => onSelection(preset)}
            >
              {preset.label}
            </QuickSelectionItem>
          );
        })}
      </BaseBox>
    </BaseBox>
  );
};

export { PresetSideBar };
