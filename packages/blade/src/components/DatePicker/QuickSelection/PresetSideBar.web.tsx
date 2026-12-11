import type { PresetSideBarProps } from './types';
import { QuickSelectionItem } from './QuickSelectionItem.web';
import { Box } from '~components/Box';
import BaseBox from '~components/Box/BaseBox';
import { Chip, ChipGroup } from '~components/Chip';
import { Divider } from '~components/Divider';
import { size } from '~tokens/global';
import { makeSpace } from '~utils';
import { makeAccessible } from '~utils/makeAccessible';

const PresetSideBar = ({
  onSelection,
  isMobile,
  presetStates,
}: PresetSideBarProps): React.ReactElement => {
  if (presetStates.length === 0) return <></>;

  if (isMobile) {
    const selectedLabel = presetStates.find((state) => state.isSelected)?.preset.label;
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
