import type React from 'react';
import type { StyledPropsBlade } from '~components/Box/styledProps';
import type { DataAnalyticsAttribute, TestID } from '~utils/types';

type QuestionnaireOption = {
  /**
   * What goes in the answer's `selectedValues` when this option is picked
   */
  value: string;
  /**
   * The option as the user reads it, such as "Only today's failed payments"
   */
  title: string;
  /**
   * A smaller second line, such as "Up to 42 payments"
   */
  description?: string;
  /**
   * Shows a "Suggested" tag after the title
   *
   * @default false
   */
  isSuggested?: boolean;
};

type QuestionnaireQuestion = {
  /**
   * Identifies the question; its answer is stored under this key. Must be unique.
   */
  name: string;
  /**
   * The question, such as "Which payments should Ray refund?"
   */
  title: string;
  /**
   * A smaller second line, such as "Pick all that apply."
   */
  description?: string;
  /**
   * The answers to pick from. "Something else" is added as the last row, where the user can type an
   * answer that isn't listed. Leave `options` out to ask for a written answer.
   */
  options?: QuestionnaireOption[];
  /**
   * Whether one option or several can be picked. With `single`, picking an option answers the
   * question and moves on. With `multiple`, the user picks and then presses Submit.
   *
   * @default 'single'
   */
  selectionType?: 'single' | 'multiple';
  /**
   * Whether the question must be answered. Optional questions show a Skip button.
   *
   * @default false
   */
  isRequired?: boolean;
  /**
   * Placeholder of the box for a written answer. Used only when there are no `options`.
   *
   * @default 'Type your answer'
   */
  placeholder?: string;
};

type QuestionnaireAnswer = {
  /**
   * Values of the picked options. Empty when the user only wrote an answer.
   */
  selectedValues: string[];
  /**
   * What the user wrote, for a written question or under "Something else"
   */
  text?: string;
};

/**
 * Answers by question `name`. A question that was skipped or not answered yet has no entry.
 */
type QuestionnaireValue = Record<string, QuestionnaireAnswer>;

type QuestionnaireStatus = 'ready' | 'submitted' | 'error' | 'answered' | 'closed';

type QuestionnaireProps = {
  /**
   * The questions, shown one at a time in this order
   */
  questions: QuestionnaireQuestion[];
  /**
   * Answers by question `name`. Pass it with `onChange` to control them.
   */
  value?: QuestionnaireValue;
  /**
   * Answers to start with when uncontrolled, such as a saved draft. The card opens on the first
   * question without an answer.
   */
  defaultValue?: QuestionnaireValue;
  /**
   * Called when an answer changes
   */
  onChange?: ({ value }: { value: QuestionnaireValue }) => void;
  /**
   * Called with every answer after the last question, and again when the user presses "Try again".
   * Skipped questions are left out.
   *
   * Set `status` to `submitted` here, before the request starts, so the answers can't be sent twice.
   */
  onSubmit: ({ value }: { value: QuestionnaireValue }) => void;
  /**
   * Where the answers are on their way to the agent. `ready`, `submitted` and `error` mean the same
   * as in `ChatInput`.
   *
   * - `ready`: the user can answer
   * - `submitted`: the answers are being sent. Every control is locked.
   * - `error`: sending failed. The answers stay, with a "Try again" button.
   * - `answered`: the agent has the answers. The card becomes a short summary.
   * - `closed`: the agent no longer needs an answer. The card becomes the one line in `closedText`.
   *
   * @default 'ready'
   */
  status?: QuestionnaireStatus;
  /**
   * The line shown when `status` is `closed`
   *
   * @default 'Question closed: Ray no longer needs an answer'
   */
  closedText?: string;
} & TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;

/**
 * Internal: an element that can take focus, on web or React Native
 */
type Focusable = { focus?: () => void };

type QuestionnaireCardProps = {
  children: React.ReactNode;
  /**
   * Ids of the elements that name and describe the card to screen readers
   */
  labelledBy?: string;
  describedBy?: string;
  /**
   * Less space above and below, for the single line of a closed question
   */
  isCompact?: boolean;
  /**
   * Called with the digit when a number key is pressed in the card, outside a text field. Returns
   * whether the digit picked a row.
   */
  onNumberKeyPress?: (digit: number) => boolean;
  /**
   * Whether answering the question before this one brought it up, rather than an arrow
   */
  isShownByAnswer?: boolean;
  onFocusWithinChange: (isFocusWithin: boolean) => void;
} & TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;

type QuestionnaireRowProps = Pick<QuestionnaireOption, 'title' | 'description' | 'isSuggested'> & {
  /**
   * Number on the small key before the title
   */
  number: number;
  isSelected: boolean;
  isDisabled: boolean;
  isLoading?: boolean;
  onPress: () => void;
};

type QuestionnaireCheckboxRowProps = {
  option: QuestionnaireOption;
  isSelected: boolean;
  isDisabled: boolean;
  isInvalid: boolean;
  onChange: (isChecked: boolean) => void;
};

type QuestionnaireWriteRowProps = {
  text: string;
  /**
   * Whether the question is a single choice. The row then has its own submit arrow, as the question
   * has no Submit button, and its text lines up with numbered rows instead of checkboxes.
   */
  isSingle: boolean;
  isDisabled: boolean;
  isLoading: boolean;
  onChange: (text: string) => void;
  /**
   * Called only when there is text
   */
  onSubmit: () => void;
};

export type {
  Focusable,
  QuestionnaireAnswer,
  QuestionnaireCardProps,
  QuestionnaireCheckboxRowProps,
  QuestionnaireOption,
  QuestionnaireProps,
  QuestionnaireQuestion,
  QuestionnaireRowProps,
  QuestionnaireStatus,
  QuestionnaireValue,
  QuestionnaireWriteRowProps,
};
