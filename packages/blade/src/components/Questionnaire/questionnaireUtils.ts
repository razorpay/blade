import type { QuestionnaireAnswer, QuestionnaireQuestion, QuestionnaireValue } from './types';

const emptyAnswer: QuestionnaireAnswer = { selectedValues: [] };

type QuestionType = 'single' | 'multiple' | 'text';

const getQuestionType = ({ options, selectionType }: QuestionnaireQuestion): QuestionType => {
  if (!options?.length) return 'text';
  return selectionType ?? 'single';
};

// names can come from an AI model, so one like "constructor" must not find Object's own property
const hasAnswer = (value: QuestionnaireValue, { name }: QuestionnaireQuestion): boolean =>
  Object.prototype.hasOwnProperty.call(value, name);

const getAnswer = (
  value: QuestionnaireValue,
  question: QuestionnaireQuestion,
): QuestionnaireAnswer => (hasAnswer(value, question) ? value[question.name] : emptyAnswer);

const isAnswered = (value: QuestionnaireValue, question: QuestionnaireQuestion): boolean => {
  const { selectedValues, text } = getAnswer(value, question);
  return selectedValues.length > 0 || Boolean(text?.trim());
};

/**
 * Replaces one question's answer, or removes it when the new one is empty
 */
const setAnswer = (
  value: QuestionnaireValue,
  question: QuestionnaireQuestion,
  { selectedValues, text }: QuestionnaireAnswer,
): QuestionnaireValue => {
  if (selectedValues.length === 0 && !text) {
    if (!hasAnswer(value, question)) return value;
    const { [question.name]: _previous, ...others } = value;
    return others;
  }
  return { ...value, [question.name]: text ? { selectedValues, text } : { selectedValues } };
};

/**
 * Only the answered questions, which is what the product receives
 */
const getAnsweredValue = (
  value: QuestionnaireValue,
  questions: QuestionnaireQuestion[],
): QuestionnaireValue =>
  Object.fromEntries(
    questions
      .filter((question) => isAnswered(value, question))
      .map((question) => {
        const { selectedValues, text } = getAnswer(value, question);
        const trimmedText = text?.trim();
        return [
          question.name,
          trimmedText ? { selectedValues, text: trimmedText } : { selectedValues },
        ];
      }),
  );

/**
 * The first question without an answer, or the last one when all of them have one
 */
const getFirstUnansweredName = (
  value: QuestionnaireValue,
  questions: QuestionnaireQuestion[],
): string => {
  const question = questions.find((item) => !isAnswered(value, item));
  return (question ?? questions[questions.length - 1]).name;
};

/**
 * An answer as one line of text, such as "Email the customer, SMS the customer"
 */
const getAnswerSummary = (value: QuestionnaireValue, question: QuestionnaireQuestion): string => {
  const { selectedValues, text } = getAnswer(value, question);
  const titles = (question.options ?? [])
    .filter((option) => selectedValues.includes(option.value))
    .map((option) => option.title);
  return [...titles, text?.trim()].filter(Boolean).join(', ');
};

export {
  emptyAnswer,
  getAnswer,
  getAnsweredValue,
  getAnswerSummary,
  getFirstUnansweredName,
  getQuestionType,
  isAnswered,
  setAnswer,
};
