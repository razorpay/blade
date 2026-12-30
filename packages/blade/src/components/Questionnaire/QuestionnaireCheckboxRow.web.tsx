import React from 'react';
import styled from 'styled-components';
import { QuestionnaireRowLabel } from './QuestionnaireRowContent';
import { getHighlightedRowStyles, getRowStyles } from './questionnaireRowStyles';
import type { Focusable, QuestionnaireCheckboxRowProps } from './types';
import { Checkbox } from '~components/Checkbox';

const StyledCheckboxRow = styled.div<{ $isSelected: boolean; $isDisabled: boolean }>(
  ({ theme, $isSelected, $isDisabled }) => ({
    ...getRowStyles({ theme, isSelected: $isSelected, isDisabled: $isDisabled }),
    position: 'relative',
    // the row has its own space above and below
    '& label': { marginTop: 0, marginBottom: 0 },
    // stretches the checkbox's label over the whole row, so pressing anywhere ticks it
    '& label::after': { content: '""', position: 'absolute', inset: 0 },
    '&:has(input:focus-visible)': getHighlightedRowStyles(theme),
  }),
);

/**
 * Internal: a row that is ticked, for a question with several answers
 */
const _QuestionnaireCheckboxRow: React.ForwardRefRenderFunction<
  Focusable,
  QuestionnaireCheckboxRowProps
> = ({ option, isSelected, isDisabled, isInvalid, onChange }, ref) => (
  <StyledCheckboxRow $isSelected={isSelected} $isDisabled={isDisabled}>
    <Checkbox
      ref={ref as never}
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
  </StyledCheckboxRow>
);

const QuestionnaireCheckboxRow = React.forwardRef(_QuestionnaireCheckboxRow);

export { QuestionnaireCheckboxRow };
