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

The full prop types are in [`types.ts`](../types.ts).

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
