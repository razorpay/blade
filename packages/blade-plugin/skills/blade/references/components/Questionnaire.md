## Component Name

Questionnaire

## Description

Questionnaire is a short form an AI agent asks the user to fill in, one question at a time, with single choice, multiple choice and written answers. Picking a row of a single choice answers it and moves to the next question. Multiple choice and written answers have a Submit button. The last row of every choice is "Something else", a text field in the row itself for an answer that isn't listed. After the last question, `onSubmit` gets every answer, and `status` shows whether they are being sent, failed, or reached the agent.

## TypeScript Types

```typescript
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
} & { testID?: string } &
  DataAnalyticsAttribute &
  StyledPropsBlade;
```

## Usage Guidelines

**How it behaves**

- "Something else" is added as the last row of every choice. The user types right in the row, and the text arrives in the answer's `text`.
- In "Something else", Enter submits and Shift + Enter adds a line. In a single choice an arrow at the end of the row submits too.
- With `single`, writing an answer replaces the picked option. With `multiple`, it is added to the picked options.
- Skipped questions are left out of `value`. Questions without `isRequired` have a Skip button.
- Question and option text is shown as plain text. Markdown and HTML are not rendered.
- `closedText` names Ray by default. Pass your own line if another agent asks the questions.

**Do**

- Set `status` to `submitted` inside `onSubmit`, before the request starts. Until then the user can still press an answer, so the answers could be sent twice.
- Set `status` to `error` when the request fails. The answers stay, and "Try again" calls `onSubmit` again with every answer.
- Give each question a unique `name`, and each option a `value` that is unique within its question.
- Check the answers on the server before the agent acts on them, as with any user input.
- Use Questionnaire when the agent can't go on without a choice only the user can make.
- Ask few questions, and keep options short and different from each other.
- Mark one option `isSuggested` when the agent has a good reason to prefer it.
- Set `status` to `closed` when the agent no longer needs the answer, such as after the user sends a new message.

**Don't**

- Don't add your own "Something else" or "Other" option.
- Don't use Questionnaire to approve an action the agent wants to take, such as creating refunds. Picking a row answers right away, with no step to confirm.
- Don't use it for regular forms in your product; use `RadioGroup`, `CheckboxGroup` and the inputs instead.
- Don't mark a question `isRequired` if the agent can carry on without it.

## Examples

### Several questions, with sending and failure

```tsx
import React from 'react';
import { Questionnaire } from '@razorpay/blade/components';
import type {
  QuestionnaireProps,
  QuestionnaireQuestion,
  QuestionnaireValue,
} from '@razorpay/blade/components';

const questions: QuestionnaireQuestion[] = [
  {
    name: 'refund',
    title: 'Which payments should Ray refund?',
    isRequired: true,
    options: [
      { value: 'today', title: "Only today's failed payments", isSuggested: true },
      {
        value: 'week',
        title: 'All failed payments this week',
        description: 'Up to 42 payments',
      },
    ],
  },
  {
    name: 'notices',
    title: 'Which notices should Ray send?',
    description: 'Pick all that apply.',
    selectionType: 'multiple',
    options: [
      { value: 'email', title: 'Email the customer' },
      { value: 'sms', title: 'SMS the customer' },
    ],
  },
  {
    name: 'note',
    title: 'Anything Ray should tell the customers?',
    placeholder: 'Type a short note',
  },
];

const RefundQuestions = ({
  sendAnswers,
}: {
  sendAnswers: (value: QuestionnaireValue) => Promise<void>;
}) => {
  const [status, setStatus] = React.useState<QuestionnaireProps['status']>('ready');

  return (
    <Questionnaire
      questions={questions}
      status={status}
      onSubmit={async ({ value }) => {
        setStatus('submitted');
        try {
          await sendAnswers(value);
          setStatus('answered');
        } catch {
          setStatus('error');
        }
      }}
    />
  );
};

export default RefundQuestions;
```

### A question the agent no longer needs answered

```tsx
import React from 'react';
import { Questionnaire } from '@razorpay/blade/components';

const ClosedQuestion = () => {
  return (
    <Questionnaire
      questions={[{ name: 'note', title: 'Anything Ray should tell the customers?' }]}
      status="closed"
      closedText="Question closed: these payments were already refunded"
      onSubmit={() => undefined}
    />
  );
};

export default ClosedQuestion;
```
