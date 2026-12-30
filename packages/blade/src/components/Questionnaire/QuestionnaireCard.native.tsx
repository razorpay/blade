import React from 'react';
import type { Focusable, QuestionnaireCardProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';

/**
 * Internal: the card around a question. Not `accessible` itself, which would hide the controls in
 * it from screen readers.
 */
const _QuestionnaireCard: React.ForwardRefRenderFunction<Focusable, QuestionnaireCardProps> = (
  {
    children,
    isCompact,
    labelledBy: _labelledBy,
    describedBy: _describedBy,
    onNumberKeyPress: _onNumberKeyPress,
    isShownByAnswer: _isShownByAnswer,
    onFocusWithinChange: _onFocusWithinChange,
    testID,
    ...rest
  },
  ref,
) => (
  <BaseBox
    ref={ref as never}
    width="100%"
    paddingX="spacing.5"
    paddingY={isCompact ? 'spacing.4' : 'spacing.5'}
    backgroundColor="surface.background.gray.intense"
    borderWidth="thin"
    borderColor="surface.border.gray.muted"
    borderRadius="medium"
    {...metaAttribute({ name: MetaConstants.Questionnaire, testID })}
    {...getStyledProps(rest)}
    {...makeAnalyticsAttribute(rest)}
  >
    {children}
  </BaseBox>
);

const QuestionnaireCard = React.forwardRef(_QuestionnaireCard);

export { QuestionnaireCard };
