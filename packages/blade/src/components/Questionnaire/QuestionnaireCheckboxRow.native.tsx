import React from 'react';
import { View } from 'react-native';
import { QuestionnaireRowLabel } from './QuestionnaireRowContent';
import type { Focusable, QuestionnaireCheckboxRowProps } from './types';
import { useTheme } from '~components/BladeProvider';
import { Checkbox } from '~components/Checkbox';

/**
 * Internal: a row that is ticked, for a question with several answers
 */
const _QuestionnaireCheckboxRow: React.ForwardRefRenderFunction<
  Focusable,
  QuestionnaireCheckboxRowProps
> = ({ option, isSelected, isDisabled, isInvalid, onChange }, ref) => {
  const { theme } = useTheme();
  return (
    <View
      // Checkbox doesn't pass its ref on in React Native
      ref={ref as React.Ref<View>}
      style={{
        paddingHorizontal: theme.spacing[3],
        // Checkbox adds the rest of the row's space itself
        paddingVertical: theme.spacing[3] - theme.spacing[1],
        borderRadius: theme.border.radius.small,
        backgroundColor: isSelected
          ? theme.colors.interactive.background.gray.default
          : 'transparent',
      }}
    >
      <Checkbox
        value={option.value}
        isChecked={isSelected}
        isDisabled={isDisabled}
        validationState={isInvalid ? 'error' : 'none'}
        onChange={({ isChecked }) => onChange(isChecked)}
      >
        <QuestionnaireRowLabel
          title={option.title}
          description={option.description}
          isSuggested={option.isSuggested}
          isMuted={isDisabled && !isSelected}
        />
      </Checkbox>
    </View>
  );
};

const QuestionnaireCheckboxRow = React.forwardRef(_QuestionnaireCheckboxRow);

export { QuestionnaireCheckboxRow };
