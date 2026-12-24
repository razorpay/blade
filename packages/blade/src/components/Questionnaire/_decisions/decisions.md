# Questionnaire

A short form an AI agent asks the user to fill in when it can't go on without a choice only the user can make. It shows one question at a time: single choice, multiple choice or a written answer. It is part of the AI Elements family, next to `ChatInput` and `ChatMessage`.

It is not for approving an action the agent wants to take. Picking a row answers right away, with no step to confirm.

## Design

Blade DSL file, AI Elements page, `Questionnaire`.

## API

```jsx
import { Questionnaire } from '@razorpay/blade/components';

<Questionnaire
  questions={[
    {
      name: 'refund',
      title: 'Which payments should Ray refund?',
      isRequired: true,
      options: [
        { value: 'today', title: "Only today's failed payments", isSuggested: true },
        { value: 'week', title: 'All failed payments this week', description: 'Up to 42 payments' },
      ],
    },
    { name: 'note', title: 'Anything Ray should tell the customers?' },
  ]}
  status={status}
  onSubmit={({ value }) => sendAnswers(value)}
/>;
```

<details>
  <summary>Alternate API: compound components</summary>

```jsx
<Questionnaire onSubmit={onSubmit}>
  <QuestionnaireQuestion name="refund" title="Which payments should Ray refund?">
    <QuestionnaireOption value="today" title="Only today's failed payments" isSuggested />
  </QuestionnaireQuestion>
</Questionnaire>
```

- Pros
  - Reads like `RadioGroup` and most Blade components
- Cons
  - The questions come from the agent as data, so every product would write the same loop to turn them into components
  - The card needs the whole list to count the questions, find the first unanswered one and check the required ones, so it would have to read its children back into data
  - It suggests that any content can go inside, while an option is only text

</details>

### Props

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
} & { testID?: string } & DataAnalyticsAttribute &
  StyledPropsBlade;
```

## Examples

### One question

A single choice answers with one press, so `onSubmit` is called as soon as the user picks a row.

```jsx
<Questionnaire
  questions={[
    {
      name: 'refund',
      title: 'Which payments should Ray refund?',
      options: [
        { value: 'today', title: "Only today's failed payments", isSuggested: true },
        { value: 'week', title: 'All failed payments this week' },
      ],
    },
  ]}
  onSubmit={({ value }) => sendAnswers(value)}
/>
```

### Sending, and trying again after a failure

The product sets `status` as the request goes on. After `error` the answers stay, and "Try again" calls `onSubmit` with all of them.

```jsx
const [status, setStatus] = React.useState('ready');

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
/>;
```

### Saving a draft

Pass `value` with `onChange` to keep the answers yourself. The card opens on the first question without an answer.

```jsx
<Questionnaire
  questions={questions}
  value={draft}
  onChange={({ value }) => saveDraft(value)}
  onSubmit={({ value }) => sendAnswers(value)}
/>
```

### A question the agent no longer needs

`closed` turns the card into one line, for example after the user sends a new message instead.

```jsx
<Questionnaire
  questions={questions}
  status="closed"
  closedText="Question closed: these payments were already refunded"
  onSubmit={onSubmit}
/>
```

## Decisions

| Decision                                                                              | Why                                                                                                                                |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `questions` is data, not children                                                     | They come from the agent as data, and the card needs the whole list. See the alternate API above.                                  |
| No `options` means a written answer, so there is no `type` prop                       | A `type` could disagree with `options`. `selectionType` has the same name and values as in `Dropdown`.                             |
| "Something else" is always added, and can't be turned off                             | The agent can't know every answer, and the user must never have to pick a wrong one.                                               |
| "Something else" is a text field in its row                                           | An extra box below the rows would move the card and hide what the row does.                                                        |
| Single choice answers with one press                                                  | Most questions have one quick answer. The arrow on the row says that pressing it moves on.                                         |
| `status` is controlled, and uses `ready`, `submitted` and `error` as `ChatInput` does | Only the product knows if the request worked. `answered` and `closed` are the two endings a question has and a chat input doesn't. |
| `onSubmit` is called once, after the last question                                    | The agent needs the answers together. `onChange` reports each one for saving a draft.                                              |
| Skipped questions are left out of `value`                                             | An empty answer would look like one the user gave.                                                                                 |
| Text is shown as plain text                                                           | Questions and options are written by an AI model, so they must not be able to add markup.                                          |

## Accessibility

- The card is a `group` named by the question and described by its description and error.
- Rows of a single choice are buttons with `aria-pressed`, not radios, because pressing one answers and moves on. Moving through radios with the arrow keys would do that by accident.
- Number keys 1 to 9 pick a row on web while focus is in the card, but never while typing.
- In "Something else", Enter submits and Shift + Enter adds a line.
- Focus moves to the next question's answer after each answer. It stays in the card when the controls lock, and is never taken from somewhere else on the page.
- Submitting a required question empty shows a message, which screen readers read out, and moves focus to the answer.
- A double click, a double tap or a held key never answers two questions.

## Open Questions

- The labels ("Skip", "Submit", "Something else", "Try again") are in English and fixed. Props for them can be added when a product needs another language.
