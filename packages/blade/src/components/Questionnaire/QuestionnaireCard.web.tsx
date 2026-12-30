import React from 'react';
import styled from 'styled-components';
import type { Focusable, QuestionnaireCardProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { getFocusRingStyles } from '~utils/getFocusRingStyles';
import { makeAccessible } from '~utils/makeAccessible';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';

const StyledQuestionnaireCard = styled(BaseBox)(({ theme }) => ({
  outline: 'none',
  '&:focus-visible': getFocusRingStyles({ theme }),
}));

/**
 * Internal: the card around a question. It can take focus itself, so focus has somewhere to stay
 * while the controls are locked, and pressing its empty space turns the number keys on.
 */
const _QuestionnaireCard: React.ForwardRefRenderFunction<Focusable, QuestionnaireCardProps> = (
  {
    children,
    labelledBy,
    describedBy,
    isCompact,
    onNumberKeyPress,
    isShownByAnswer,
    onFocusWithinChange,
    testID,
    ...rest
  },
  ref,
) => {
  // A double click or a held key on the last question's answer carries on into this one. The card is
  // a new element for each question, so a press that starts here always counts.
  const hasNewPress = React.useRef(false);
  const isCarriedOver = (isNewPress: boolean): boolean => {
    if (isNewPress) hasNewPress.current = true;
    return Boolean(isShownByAnswer) && !hasNewPress.current;
  };

  const ignoreDoubleClick = (event: React.MouseEvent): void => {
    if (!isCarriedOver(event.detail <= 1)) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>): void => {
    // or a held number would be typed into this question's text box
    if (isCarriedOver(!event.repeat)) event.preventDefault();
    if (event.repeat) return;
    if (event.ctrlKey || event.metaKey || event.altKey || !/^[1-9]$/.test(event.key)) return;
    if ((event.target as HTMLElement).closest('input, textarea')) return;
    // the next question can move focus to a text box, which would then get this character
    if (onNumberKeyPress?.(Number(event.key))) event.preventDefault();
  };

  return (
    <StyledQuestionnaireCard
      ref={ref as never}
      width="100%"
      paddingX="spacing.5"
      paddingY={isCompact ? 'spacing.4' : 'spacing.5'}
      backgroundColor="surface.background.gray.intense"
      borderWidth="thin"
      borderColor="surface.border.gray.muted"
      borderRadius="medium"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      onMouseDownCapture={ignoreDoubleClick}
      onClickCapture={ignoreDoubleClick}
      onFocus={() => onFocusWithinChange(true)}
      onBlur={(event: React.FocusEvent<HTMLElement>) =>
        onFocusWithinChange(event.currentTarget.contains(event.relatedTarget))
      }
      {...makeAccessible({ role: 'group', labelledBy, describedBy })}
      {...metaAttribute({ name: MetaConstants.Questionnaire, testID })}
      {...getStyledProps(rest)}
      {...makeAnalyticsAttribute(rest)}
    >
      {children}
    </StyledQuestionnaireCard>
  );
};

const QuestionnaireCard = React.forwardRef(_QuestionnaireCard);

export { QuestionnaireCard };
