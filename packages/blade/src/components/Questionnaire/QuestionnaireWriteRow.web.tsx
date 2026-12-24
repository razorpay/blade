import React from 'react';
import styled from 'styled-components';
import { QuestionnaireRowKey } from './QuestionnaireRowContent';
import {
  getHighlightedRowStyles,
  getRowStyles,
  StyledRowKey,
  StyledRowTrailing,
} from './questionnaireRowStyles';
import type { Focusable, QuestionnaireWriteRowProps } from './types';
import { ArrowRightIcon } from '~components/Icons';
import { Spinner } from '~components/Spinner';
import getTextStyles from '~components/Typography/Text/getTextStyles';
import { getFocusRingStyles } from '~utils/getFocusRingStyles';
import { makeAccessible } from '~utils/makeAccessible';
import { makeBorderSize } from '~utils/makeBorderSize';
import { makeSpace } from '~utils/makeSpace';

const StyledSubmit = styled.button(({ theme }) => ({
  display: 'flex',
  // reaches the edges of the row, so there is more to press than the arrow itself
  margin: makeSpace(-theme.spacing[3]),
  padding: makeSpace(theme.spacing[3]),
  border: 'none',
  borderRadius: makeBorderSize(theme.border.radius.small),
  backgroundColor: 'transparent',
  cursor: 'pointer',
  '&:focus-visible': getFocusRingStyles({ theme, withTransition: false }),
}));

// A label, so pressing anywhere in the row puts the cursor in the field
const StyledWriteRow = styled.label<{
  $isSelected: boolean;
  $isDisabled: boolean;
  $isSingle: boolean;
}>(({ theme, $isSelected, $isDisabled, $isSingle }) => ({
  ...getRowStyles({ theme, isSelected: $isSelected, isDisabled: $isDisabled }),
  gap: makeSpace(theme.spacing[$isSingle ? 3 : 2]),
  cursor: $isDisabled ? 'not-allowed' : 'text',
  '&:focus-within': getHighlightedRowStyles(theme),
  '&:has(textarea:focus-visible)': getFocusRingStyles({ theme, withTransition: false }),
}));

// The field and a hidden copy of its text share one grid cell. The copy grows with the text, and the
// field with it, also when the card gets narrower.
const StyledField = styled.span<{ $isMuted: boolean }>(({ theme, $isMuted }) => {
  const text = {
    ...getTextStyles({
      variant: 'body',
      size: 'medium',
      color: $isMuted ? 'surface.text.gray.disabled' : 'surface.text.gray.normal',
      theme,
    }),
    gridArea: '1 / 1',
    minWidth: 0,
    margin: 0,
    padding: 0,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
  } as const;

  return {
    display: 'grid',
    flex: 1,
    minWidth: 0,
    '&::after': { ...text, content: 'attr(data-text) " "', visibility: 'hidden' },
    '& textarea': {
      ...text,
      width: '100%',
      border: 'none',
      outline: 'none',
      resize: 'none',
      overflow: 'hidden',
      backgroundColor: 'transparent',
      cursor: 'inherit',
      '&::placeholder': {
        color: theme.colors.surface.text.gray[$isMuted ? 'disabled' : 'muted'],
        opacity: 1,
      },
    },
  };
});

/**
 * Internal: the "Something else" row, which is itself a text field. Enter submits, and so does the
 * arrow a single choice shows once there is text.
 */
const _QuestionnaireWriteRow: React.ForwardRefRenderFunction<
  Focusable,
  QuestionnaireWriteRowProps
> = ({ text, isSingle, isDisabled, isLoading, onChange, onSubmit }, ref) => {
  const isSelected = text.trim().length > 0;
  const isMuted = isDisabled && !isSelected;

  return (
    <StyledWriteRow $isSelected={isSelected} $isDisabled={isDisabled} $isSingle={isSingle}>
      <StyledRowKey {...makeAccessible({ hidden: true })}>
        <QuestionnaireRowKey isMuted={isMuted} />
      </StyledRowKey>
      <StyledField data-text={text} $isMuted={isMuted}>
        <textarea
          ref={ref as React.Ref<HTMLTextAreaElement>}
          rows={1}
          value={text}
          placeholder="Something else"
          disabled={isDisabled}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            // Enter also confirms a character in an input method, such as for Japanese
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (isSelected && !event.repeat) onSubmit();
          }}
          {...makeAccessible({ label: 'Something else' })}
        />
      </StyledField>
      {isSingle ? (
        <StyledRowTrailing>
          {isLoading ? <Spinner color="primary" accessibilityLabel="Sending" /> : null}
          {isSelected && !isDisabled ? (
            <StyledSubmit
              type="button"
              onClick={(event) => {
                // a double click on the last question must not send the answers twice
                if (event.detail <= 1) onSubmit();
              }}
              {...makeAccessible({ label: 'Submit' })}
            >
              <ArrowRightIcon size="medium" color="surface.icon.gray.normal" />
            </StyledSubmit>
          ) : null}
        </StyledRowTrailing>
      ) : null}
    </StyledWriteRow>
  );
};

const QuestionnaireWriteRow = React.forwardRef(_QuestionnaireWriteRow);

export { QuestionnaireWriteRow };
