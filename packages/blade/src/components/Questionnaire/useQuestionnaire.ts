import React from 'react';
import { canMoveFocus, focusElement } from './focusElement';
import {
  emptyAnswer,
  getAnswer,
  getAnsweredValue,
  getFirstUnansweredName,
  getQuestionType,
  isAnswered,
  setAnswer,
} from './questionnaireUtils';
import type {
  Focusable,
  QuestionnaireAnswer,
  QuestionnaireProps,
  QuestionnaireValue,
} from './types';
import { announce } from '~components/LiveAnnouncer/LiveAnnouncer';
import { getPlatformType } from '~utils/getPlatformType';
import { useControllableState } from '~utils/useControllable';
import { useIsomorphicLayoutEffect } from '~utils/useIsomorphicLayoutEffect';

type UseQuestionnaireProps = Required<
  Pick<QuestionnaireProps, 'questions' | 'onSubmit' | 'status' | 'closedText'>
> &
  Pick<QuestionnaireProps, 'value' | 'defaultValue' | 'onChange'>;

// how long after an answer a second tap still counts as the same double tap, in ms
const doubleTapDuration = 300;

/**
 * Internal: which question is showing, the answers, and where focus goes
 */
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
const useQuestionnaire = ({
  questions,
  value: valueProp,
  defaultValue = {},
  onChange,
  onSubmit,
  status,
  closedText,
}: UseQuestionnaireProps) => {
  const [value, setValue] = useControllableState<QuestionnaireValue>({
    value: valueProp,
    defaultValue,
    onChange: (nextValue) => onChange?.({ value: nextValue }),
  });
  // By name, so that the user stays on their question when the list changes around it. A draft opens
  // on the first question without an answer. Sent answers open on the last question, as that is
  // where they were sent from.
  const [currentName, setCurrentName] = React.useState(() =>
    status === 'ready'
      ? getFirstUnansweredName(value, questions)
      : questions[questions.length - 1].name,
  );
  // the question submitted empty
  const [invalidName, setInvalidName] = React.useState<string>();
  // asks to focus the answer, with a new object each time so that asking twice works
  const [focusRequest, setFocusRequest] = React.useState<Record<string, never>>();

  const [isShownByAnswer, setIsShownByAnswer] = React.useState(false);

  const cardRef = React.useRef<Focusable>(null);
  const answerRef = React.useRef<Focusable>(null);
  const textRef = React.useRef<Focusable>(null);
  const submitRef = React.useRef<Focusable>(null);
  const isFocusWithin = React.useRef(false);
  const answeredAt = React.useRef(0);
  const previousStatus = React.useRef(status);

  const storedIndex = questions.findIndex(({ name }) => name === currentName);
  const firstUnansweredName = getFirstUnansweredName(value, questions);
  // the question was taken away while the card is open, such as when the agent asks a new set
  if (storedIndex === -1) setCurrentName(firstUnansweredName);
  const index =
    storedIndex === -1
      ? questions.findIndex(({ name }) => name === firstUnansweredName)
      : storedIndex;
  const question = questions[index];
  const type = getQuestionType(question);
  const answer = getAnswer(value, question);
  const isLast = index === questions.length - 1;
  const isSending = status === 'submitted';
  const isInvalid = invalidName === question.name;
  // the text field is the only answer, as writing under a single choice replaces the picked row
  const hasOnlyText = type === 'text' || (type === 'single' && Boolean(answer.text));

  const getErrorText = (): string | undefined => {
    if (isInvalid) {
      if (type === 'text') return 'Type an answer to continue.';
      return type === 'multiple'
        ? 'Choose at least one option to continue.'
        : 'Choose an option to continue.';
    }
    return status === 'error' ? 'Your answer wasn’t sent. Try again.' : undefined;
  };
  const errorText = getErrorText();

  const goTo = (nextIndex: number, { isByAnswer }: { isByAnswer: boolean }): void => {
    setCurrentName(questions[nextIndex].name);
    if (isByAnswer) answeredAt.current = Date.now();
    setIsShownByAnswer(isByAnswer);
    setInvalidName(undefined);
    setFocusRequest({});
  };

  const showRequired = (requiredIndex: number): void => {
    if (requiredIndex === index) setFocusRequest({});
    else goTo(requiredIndex, { isByAnswer: true });
    setInvalidName(questions[requiredIndex].name);
  };

  const send = (nextValue: QuestionnaireValue): void => {
    const missingIndex = questions.findIndex(
      (item) => item.isRequired && !isAnswered(nextValue, item),
    );
    if (missingIndex === -1) {
      onSubmit({ value: getAnsweredValue(nextValue, questions) });
    } else {
      showRequired(missingIndex);
    }
  };

  const goOn = (nextValue: QuestionnaireValue): void => {
    if (isLast) send(nextValue);
    else goTo(index + 1, { isByAnswer: true });
  };

  const changeAnswer = (nextAnswer: QuestionnaireAnswer): QuestionnaireValue => {
    const nextValue = setAnswer(value, question, nextAnswer);
    setValue(() => nextValue);
    if (isAnswered(nextValue, question)) setInvalidName(undefined);
    return nextValue;
  };

  // On web the card tells a double click by the browser's click count. React Native has no count.
  const isDoubleTap = (): boolean =>
    getPlatformType() === 'react-native' && Date.now() - answeredAt.current < doubleTapDuration;

  const pick = (option: string): void => {
    if (isSending || isDoubleTap()) return;
    goOn(changeAnswer({ selectedValues: [option] }));
  };

  const toggle = (option: string, isChecked: boolean): void => {
    if (isDoubleTap()) return;
    // in the order the options are listed, not the order they were pressed
    const selectedValues = (question.options ?? [])
      .map((item) => item.value)
      .filter((item) => (item === option ? isChecked : answer.selectedValues.includes(item)));
    changeAnswer({ ...answer, selectedValues });
  };

  const write = (text: string): void => {
    // a written answer to a single choice replaces the picked row
    changeAnswer({ selectedValues: type === 'multiple' ? answer.selectedValues : [], text });
  };

  const skip = (): void => {
    if (isDoubleTap()) return;
    goOn(changeAnswer(emptyAnswer));
  };

  const submit = (): void => {
    if (isDoubleTap()) return;
    if (question.isRequired && !isAnswered(value, question)) showRequired(index);
    // after a failed send, "Try again" sends everything from whichever question is showing
    else if (status === 'error') send(value);
    else goOn(value);
  };

  React.useEffect(() => {
    if (focusRequest) focusElement((hasOnlyText ? textRef : answerRef).current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest]);

  // a layout effect, so focus moves before the browser drops it from a control that got disabled
  useIsomorphicLayoutEffect(() => {
    if (previousStatus.current === status) return;
    previousStatus.current = status;
    if (isSending && type === 'single') announce('Sending your answer', 'polite');
    if (status === 'closed') announce(closedText, 'polite');

    if (status === 'ready' || !isFocusWithin.current || !canMoveFocus(cardRef.current)) return;
    focusElement(status === 'error' ? submitRef.current : cardRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  React.useEffect(() => {
    // on web the message is an alert, which screen readers read out by themselves
    if (errorText && getPlatformType() === 'react-native') announce(errorText);
  }, [errorText]);

  return {
    value,
    question,
    type,
    answer,
    index,
    isSending,
    isInvalid,
    hasFailed: status === 'error',
    errorText,
    isShownByAnswer,
    canGoBack: index > 0 && !isSending,
    canGoForward: !isLast && !isSending && isAnswered(value, question),
    refs: { card: cardRef, answer: answerRef, text: textRef, submit: submitRef },
    onFocusWithinChange: (isWithin: boolean) => {
      isFocusWithin.current = isWithin;
    },
    goBack: () => goTo(index - 1, { isByAnswer: false }),
    goForward: () => goTo(index + 1, { isByAnswer: false }),
    pick,
    toggle,
    write,
    skip,
    submit,
  };
};

type QuestionnaireState = ReturnType<typeof useQuestionnaire>;

export type { QuestionnaireState };
export { useQuestionnaire };
