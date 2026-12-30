import React from 'react';
import styled from 'styled-components';
import { QuestionnaireRowKey, QuestionnaireRowLabel } from './QuestionnaireRowContent';
import {
  getHighlightedRowStyles,
  getRowStyles,
  StyledRowKey,
  StyledRowTrailing,
} from './questionnaireRowStyles';
import type { Focusable, QuestionnaireRowProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { ArrowRightIcon } from '~components/Icons';
import { Spinner } from '~components/Spinner';
import { Text } from '~components/Typography';
import { getFocusRingStyles } from '~utils/getFocusRingStyles';
import { makeAccessible } from '~utils/makeAccessible';
import { makeSpace } from '~utils/makeSpace';

const StyledArrow = styled.span({ display: 'flex', opacity: 0 });

const StyledRow = styled.button<{ $isSelected: boolean }>(({ theme, $isSelected, disabled }) => ({
  ...getRowStyles({ theme, isSelected: $isSelected, isDisabled: Boolean(disabled) }),
  gap: makeSpace(theme.spacing[3]),
  border: 'none',
  font: 'inherit',
  color: 'inherit',
  textAlign: 'left',
  cursor: disabled ? 'not-allowed' : 'pointer',
  [`&:hover:not(:disabled) ${StyledArrow}, &:focus-visible ${StyledArrow}`]: { opacity: 1 },
  '&:focus-visible': {
    ...getHighlightedRowStyles(theme),
    ...getFocusRingStyles({ theme, withTransition: false }),
  },
}));

/**
 * Internal: a row that answers a question with one press. It turns grey and shows an arrow while
 * hovered or focused.
 */
const _QuestionnaireRow: React.ForwardRefRenderFunction<Focusable, QuestionnaireRowProps> = (
  { title, description, number, isSuggested, isSelected, isDisabled, isLoading = false, onPress },
  ref,
) => {
  // the picked row stays readable while its answer is being sent
  const isMuted = isDisabled && !isSelected;

  return (
    <StyledRow
      ref={ref as React.Ref<HTMLButtonElement>}
      type="button"
      disabled={isDisabled}
      $isSelected={isSelected}
      onClick={(event) => {
        // a double click on the last question must not send the answers twice
        if (event.detail > 1) return;
        onPress();
      }}
      onKeyDown={(event) => {
        // a held Enter must not answer the next question too
        if (event.repeat && event.key === 'Enter') event.preventDefault();
      }}
      {...makeAccessible({ pressed: isSelected })}
    >
      <StyledRowKey {...makeAccessible({ hidden: true })}>
        <QuestionnaireRowKey number={number} isMuted={isMuted} />
      </StyledRowKey>
      <BaseBox flex={1} minWidth="0px">
        <Text>
          <QuestionnaireRowLabel
            title={title}
            description={description}
            isSuggested={isSuggested}
            isMuted={isMuted}
          />
        </Text>
      </BaseBox>
      <StyledRowTrailing>
        {isLoading ? (
          <Spinner color="primary" accessibilityLabel="Sending" />
        ) : (
          <StyledArrow>
            <ArrowRightIcon size="medium" color="surface.icon.gray.normal" />
          </StyledArrow>
        )}
      </StyledRowTrailing>
    </StyledRow>
  );
};

const QuestionnaireRow = React.forwardRef(_QuestionnaireRow);

export { QuestionnaireRow };
