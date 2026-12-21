## Component Name

Suggestion

## Description

Suggestions are ready-made prompts a user sends with one press, such as "Show today's failed payments". `SuggestionGroup` holds them and decides how they look: a line of chips that scrolls sideways (`scroll`), chips that wrap onto more lines (`wrap`), or numbered rows (`stack`), such as under an assistant's reply in `ChatMessage`'s `footerActions`.

## Important Constraints

- Always place `Suggestion` inside `SuggestionGroup`. The group picks chips or rows from its `layout`, numbers the rows of a stack, and calls `onSuggestionClick`.
- `children` is the label and must be a string. Pressing sends `value` when given, otherwise the label.
- `icon` shows on chips only, not on the numbered rows of `layout="stack"`.
- Suggestions are buttons, not selectable chips: they hold no selected state. For picking options use `ChipGroup`.
- This is different from `ChatInput`'s `suggestions` prop, which shows faded ghost text inside the input.
- On React Native the scrolling line has no edge fade.

## TypeScript Types

```typescript
/**
 * Type for icon components
 */
type IconComponent = React.ComponentType<{
  size?: 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge' | '2xlarge';
  color?: string;
}>;

type SuggestionProps = {
  /**
   * The prompt to show, such as "Show today's failed payments"
   */
  children: string;
  /**
   * What is sent when pressed. Leave it out to send the label itself.
   */
  value?: string;
  /**
   * Icon before the label. Shows only on chips (layout scroll or wrap).
   */
  icon?: IconComponent;
  /**
   * Turns off this suggestion
   */
  isDisabled?: boolean;
  /**
   * Called with the value when pressed, before the group's onSuggestionClick
   */
  onClick?: ({ value }: { value: string }) => void;
  testID?: string;
} & DataAnalyticsAttribute;

type SuggestionGroupProps = {
  /**
   * The Suggestions to show
   */
  children: React.ReactNode;
  /**
   * scroll: one line of chips that scrolls sideways. wrap: chips on more lines. stack: numbered rows.
   * @default 'scroll'
   */
  layout?: 'scroll' | 'wrap' | 'stack';
  /**
   * Called with the pressed suggestion's value, usually to send it as the next message
   */
  onSuggestionClick?: ({ value }: { value: string }) => void;
  /**
   * Turns off every suggestion in the group
   */
  isDisabled?: boolean;
  /**
   * Name of the group for screen readers
   * @default 'Suggested prompts'
   */
  accessibilityLabel?: string;
  testID?: string;
} & StyledPropsBlade &
  DataAnalyticsAttribute;
```

## Usage Guidelines

**Do**

- Use `layout="scroll"` for short prompts in one line, such as above a chat input.
- Use `layout="stack"` for follow-up questions under an assistant's reply.
- Keep labels short; pass a longer prompt through `value` when the label alone is not enough.

**Don't**

- Don't use suggestions for filters or settings that stay selected; use `ChipGroup`.
- Don't put other components inside `SuggestionGroup`; it numbers and styles `Suggestion`s only.

## Examples

### Prompts above a chat input

```tsx
import React from 'react';
import { SuggestionGroup, Suggestion } from '@razorpay/blade/components';

const PromptSuggestions = ({ onSend }: { onSend: (message: string) => void }) => {
  return (
    <SuggestionGroup onSuggestionClick={({ value }) => onSend(value)}>
      <Suggestion>Show today's failed payments</Suggestion>
      <Suggestion>Why was my payout delayed?</Suggestion>
      <Suggestion value="Create a payment link for ₹500">Create a payment link</Suggestion>
    </SuggestionGroup>
  );
};

export default PromptSuggestions;
```

### Follow-up questions under a reply

```tsx
import React from 'react';
import { ChatMessage, SuggestionGroup, Suggestion, RayIcon } from '@razorpay/blade/components';

const ReplyWithQuestions = ({ onSend }: { onSend: (message: string) => void }) => {
  return (
    <ChatMessage
      senderType="other"
      leading={<RayIcon size="large" color="surface.icon.onSea.onSubtle" />}
      footerActions={
        <SuggestionGroup layout="stack" onSuggestionClick={({ value }) => onSend(value)}>
          <Suggestion>Why is the netbanking pending?</Suggestion>
          <Suggestion>How do I initiate a refund for a failed payment?</Suggestion>
        </SuggestionGroup>
      }
    >
      How can I help you next?
    </ChatMessage>
  );
};

export default ReplyWithQuestions;
```
