import React from 'react';
import { QuestionnaireCheckboxRow } from './QuestionnaireCheckboxRow';
import { QuestionnaireHeader } from './QuestionnaireHeader';
import { QuestionnaireRow } from './QuestionnaireRow';
import { QuestionnaireWriteRow } from './QuestionnaireWriteRow';
import type { QuestionnaireState } from './useQuestionnaire';
import BaseBox from '~components/Box/BaseBox';
import { Button } from '~components/Button';
import { AlertCircleIcon } from '~components/Icons';
import { TextArea } from '~components/Input/TextArea';
import { Text } from '~components/Typography';
import { getPlatformType } from '~utils/getPlatformType';
import { makeAccessible } from '~utils/makeAccessible';

const QuestionnaireError = ({ id, text }: { id: string; text: string }): React.ReactElement => (
  <BaseBox
    id={id}
    display="flex"
    flexDirection="row"
    alignItems="center"
    gap="spacing.2"
    // on React Native useQuestionnaire announces the message instead
    {...(getPlatformType() === 'react-native' ? {} : makeAccessible({ role: 'alert' }))}
  >
    <AlertCircleIcon size="small" color="feedback.icon.negative.intense" />
    <BaseBox flexShrink={1}>
      <Text variant="caption" size="small" color="feedback.text.negative.intense">
        {text}
      </Text>
    </BaseBox>
  </BaseBox>
);

type QuestionnaireFormProps = {
  state: QuestionnaireState;
  questionCount: number;
  ids: { title: string; description: string; error: string };
};

/**
 * Internal: one question with its answers, error and buttons
 */
const QuestionnaireForm = ({
  state,
  questionCount,
  ids,
}: QuestionnaireFormProps): React.ReactElement => {
  const { question, type, answer, refs, isSending, isInvalid, hasFailed } = state;
  const options = question.options ?? [];
  const isSingle = type === 'single';
  const [pickedValue] = answer.selectedValues;
  // focus goes to the picked row, or else to the first one
  const focusedValue = isSingle && pickedValue ? pickedValue : options[0]?.value;
  const text = answer.text ?? '';
  const hasSkip = !question.isRequired;
  // the rows of a single choice submit by themselves, so it has a button only to try again
  const hasSubmit = !isSingle || hasFailed;
  // without an answer or a Submit button, only Skip can show that the answers are being sent
  const isSkipSending = isSending && isSingle && !pickedValue && !text;

  return (
    <BaseBox display="flex" flexDirection="column" gap="spacing.4">
      <QuestionnaireHeader
        question={question}
        titleId={ids.title}
        descriptionId={ids.description}
        index={state.index}
        count={questionCount}
        canGoBack={state.canGoBack}
        canGoForward={state.canGoForward}
        onBack={state.goBack}
        onForward={state.goForward}
      />
      {type === 'text' ? (
        <TextArea
          ref={refs.text as never}
          accessibilityLabel={question.title}
          placeholder={question.placeholder ?? 'Type your answer'}
          value={text}
          onChange={({ value }) => state.write(value ?? '')}
          isDisabled={isSending}
          isRequired={question.isRequired}
          validationState={isInvalid ? 'error' : 'none'}
        />
      ) : (
        <BaseBox display="flex" flexDirection="column" gap="spacing.1">
          {options.map((option, optionIndex) => {
            const isSelected = answer.selectedValues.includes(option.value);
            const ref = option.value === focusedValue ? (refs.answer as never) : undefined;
            return isSingle ? (
              <QuestionnaireRow
                key={option.value}
                ref={ref}
                title={option.title}
                description={option.description}
                number={optionIndex + 1}
                isSuggested={option.isSuggested}
                isSelected={isSelected}
                isDisabled={isSending}
                isLoading={isSending && isSelected}
                onPress={() => state.pick(option.value)}
              />
            ) : (
              <QuestionnaireCheckboxRow
                key={option.value}
                ref={ref}
                option={option}
                isSelected={isSelected}
                isDisabled={isSending}
                isInvalid={isInvalid}
                onChange={(isChecked) => state.toggle(option.value, isChecked)}
              />
            );
          })}
          <QuestionnaireWriteRow
            ref={refs.text as never}
            text={text}
            isSingle={isSingle}
            isDisabled={isSending}
            isLoading={isSending && isSingle && Boolean(text)}
            onChange={state.write}
            onSubmit={state.submit}
          />
        </BaseBox>
      )}
      {state.errorText ? <QuestionnaireError id={ids.error} text={state.errorText} /> : null}
      {hasSkip || hasSubmit ? (
        <BaseBox display="flex" flexDirection="row" justifyContent="flex-end" gap="spacing.3">
          {hasSkip ? (
            <Button
              variant="secondary"
              size="small"
              isDisabled={isSending && !isSkipSending}
              isLoading={isSkipSending}
              onClick={state.skip}
            >
              Skip
            </Button>
          ) : null}
          {hasSubmit ? (
            <Button
              ref={refs.submit as never}
              size="small"
              isLoading={isSending}
              onClick={state.submit}
            >
              {hasFailed ? 'Try again' : 'Submit'}
            </Button>
          ) : null}
        </BaseBox>
      ) : null}
    </BaseBox>
  );
};

export { QuestionnaireForm };
