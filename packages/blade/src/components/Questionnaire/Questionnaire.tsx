import React from 'react';
import { QuestionnaireCard } from './QuestionnaireCard';
import { QuestionnaireForm } from './QuestionnaireForm';
import { getAnswerSummary } from './questionnaireUtils';
import type { QuestionnaireProps, QuestionnaireQuestion, QuestionnaireValue } from './types';
import { useQuestionnaire } from './useQuestionnaire';
import BaseBox from '~components/Box/BaseBox';
import { InfoIcon } from '~components/Icons';
import { Text } from '~components/Typography';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { MetaConstants } from '~utils/metaAttribute';
import { useId } from '~utils/useId';

const QuestionnaireSummary = ({
  id,
  questions,
  value,
}: {
  id: string;
  questions: QuestionnaireQuestion[];
  value: QuestionnaireValue;
}): React.ReactElement => (
  <BaseBox id={id} display="flex" flexDirection="column" gap="spacing.4">
    {questions.map((question) => {
      const summary = getAnswerSummary(value, question);
      return (
        <BaseBox key={question.name} display="flex" flexDirection="column" gap="spacing.1">
          <Text size="small" color="surface.text.gray.muted" wordBreak="break-word">
            {question.title}
          </Text>
          <Text
            color={summary ? 'surface.text.gray.normal' : 'surface.text.gray.muted'}
            wordBreak="break-word"
          >
            {summary || 'Skipped'}
          </Text>
        </BaseBox>
      );
    })}
  </BaseBox>
);

const QuestionnaireClosed = ({ id, text }: { id: string; text: string }): React.ReactElement => (
  <BaseBox display="flex" flexDirection="row" alignItems="center" gap="spacing.3">
    <InfoIcon size="medium" color="surface.icon.gray.muted" />
    <BaseBox id={id} flexShrink={1}>
      <Text size="small" color="surface.text.gray.muted" wordBreak="break-word">
        {text}
      </Text>
    </BaseBox>
  </BaseBox>
);

const QuestionnaireContent = ({
  questions,
  value,
  defaultValue,
  onChange,
  onSubmit,
  status = 'ready',
  closedText = 'Question closed: Ray no longer needs an answer',
  ...rest
}: QuestionnaireProps): React.ReactElement => {
  const state = useQuestionnaire({
    questions,
    value,
    defaultValue,
    onChange,
    onSubmit,
    status,
    closedText,
  });
  const { question, type } = state;
  const id = useId('questionnaire');
  const ids = { title: id, description: `${id}-description`, error: `${id}-error` };
  const cardProps = {
    ref: state.refs.card,
    labelledBy: id,
    onFocusWithinChange: state.onFocusWithinChange,
    ...rest,
  };

  if (status === 'closed') {
    return (
      <QuestionnaireCard key="closed" {...cardProps} isCompact>
        <QuestionnaireClosed id={id} text={closedText} />
      </QuestionnaireCard>
    );
  }

  if (status === 'answered') {
    return (
      <QuestionnaireCard key="answered" {...cardProps}>
        <QuestionnaireSummary id={id} questions={questions} value={state.value} />
      </QuestionnaireCard>
    );
  }

  const describedBy = [question.description && ids.description, state.errorText && ids.error];

  return (
    <QuestionnaireCard
      // a new element for each question, so screen readers read its name when focus moves in
      key={`question-${question.name}`}
      {...cardProps}
      describedBy={describedBy.filter(Boolean).join(' ') || undefined}
      isShownByAnswer={state.isShownByAnswer}
      onNumberKeyPress={(digit) => {
        const option = question.options?.[digit - 1];
        if (type !== 'single' || !option) return false;
        state.pick(option.value);
        return true;
      }}
    >
      <QuestionnaireForm state={state} questionCount={questions.length} ids={ids} />
    </QuestionnaireCard>
  );
};

const _Questionnaire = (props: QuestionnaireProps): React.ReactElement | null =>
  props.questions.length > 0 ? <QuestionnaireContent {...props} /> : null;

/**
 * A short form an AI agent asks the user to fill in, one question at a time.
 *
 * Picking a row of a single choice answers it and moves on. Multiple choice and written answers
 * have a Submit button. After the last question `onSubmit` gets every answer; from there `status`
 * says whether they are being sent, failed, or reached the agent.
 *
 * It isn't for approving an action the agent wants to take.
 *
 * @example
 * ```tsx
 * <Questionnaire
 *   questions={[
 *     {
 *       name: 'refund',
 *       title: 'Which payments should Ray refund?',
 *       options: [
 *         { value: 'today', title: "Only today's failed payments", isSuggested: true },
 *         { value: 'week', title: 'All failed payments this week' },
 *       ],
 *     },
 *   ]}
 *   status={status}
 *   onSubmit={({ value }) => sendAnswers(value)}
 * />
 * ```
 */
const Questionnaire = assignWithoutSideEffects(_Questionnaire, {
  componentId: MetaConstants.Questionnaire,
});

export { Questionnaire };
