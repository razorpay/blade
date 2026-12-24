## Component Name

Trace

## Description

Trace shows what an AI agent did or is doing, as a titled, folded list of steps. Each step is a `TraceItem`: a small status marker, a grey verb such as "Searched payments", and what it acted on, such as "order 4512". The title, such as "Explored 3 steps", opens a bordered card of steps joined by a thin line, like a timeline. A step with `children` opens to show its details, such as output or an error. `TraceItem` can also be used on its own.

## Important Constraints

- `Trace` only takes `TraceItem` children. The dividers and the line joining the steps are drawn by `Trace`; a `TraceItem` on its own has neither.
- `title` is required on both. Write it as a verb phrase in the right tense: present while running ("Searching payments"), past when done ("Searched payments").
- A `TraceItem` only becomes a button (with a chevron) when it has `children`.
- `Trace` starts folded. Pass `defaultIsExpanded` or control it with `isExpanded` and `onExpandChange`.
- The status marker is decorative. Screen readers hear the status before the title for `pending`, `running`, `error` and `interrupted` steps. The step's text must still say what happened: `completed` steps have no spoken status, so write their title in the past tense.

## TypeScript Types

```typescript
type TraceProps = {
  /**
   * Summary of the steps, such as "Explored 3 steps". Always shown; it opens and closes the list.
   */
  title: string;
  /**
   * Short detail after the title, such as how long the steps took ("0:12").
   */
  description?: string;
  /**
   * The steps, as `TraceItem`s.
   */
  children: React.ReactElement<TraceItemProps> | React.ReactElement<TraceItemProps>[];
  isExpanded?: boolean;
  /**
   * @default false
   */
  defaultIsExpanded?: boolean;
  onExpandChange?: ({ isExpanded }: { isExpanded: boolean }) => void;
  testID?: string;
} & StyledPropsBlade &
  DataAnalyticsAttribute;

type TraceItemProps = {
  /**
   * What the agent did, such as "Searched payments". For `type="thought"`, the whole line of narration.
   */
  title: string;
  /**
   * What the step acted on, such as "order 4512". Cut to one line when it is long.
   */
  target?: string;
  /**
   * Short trailing detail, such as how long the step took ("0.4s").
   */
  description?: string;
  /**
   * @default 'action'
   */
  type?: 'action' | 'thought';
  /**
   * pending: dashed ring. running: spinning blue arc and blue title. completed: blue dot.
   * error: red dot and red title. approval: orange dot and a "Needs approval" badge.
   * interrupted: grey ring.
   * @default 'completed'
   */
  status?: 'pending' | 'running' | 'completed' | 'error' | 'approval' | 'interrupted';
  /**
   * Details shown when the step is opened, such as its output or an error.
   */
  children?: React.ReactNode;
  isExpanded?: boolean;
  /**
   * @default false
   */
  defaultIsExpanded?: boolean;
  onExpandChange?: ({ isExpanded }: { isExpanded: boolean }) => void;
  testID?: string;
} & StyledPropsBlade &
  DataAnalyticsAttribute;
```

## Usage Guidelines

**Do**

- Use `Trace` to show an agent's tool calls and steps in a chat, above its answer.
- Map your agent's step state onto `status`: not started is `pending`, in progress is `running`, finished is `completed`, failed is `error`, waiting for a person is `approval`, stopped early is `interrupted`.
- Use `type="thought"` for a line of the agent's reasoning rather than an action.
- Put output, search results or an error in `children`, so people can open the step to check it.
- Label each part of the details (Input, Output, Error) with `<Text size="xsmall" weight="semibold" textTransform="uppercase" color="surface.text.gray.muted">`, so the labels sit behind the step row. Use `color="feedback.text.negative.intense"` for Error.

**Don't**

- Don't put the approval form inside a step. The step shows "Needs approval"; the approval itself belongs above the chat input.
- Don't use the marker colour alone to say a step failed. Write it in the title ("Couldn’t create refund").
- Don't use `Trace` for general lists or timelines that are not agent activity. Use `List` or `StepGroup` instead.

## Examples

### Trace with steps

```tsx
import React from 'react';
import { Trace, TraceItem, Text } from '@razorpay/blade/components';

const AgentSteps = () => {
  return (
    <Trace title="Explored 3 steps" description="0:12" defaultIsExpanded>
      <TraceItem status="completed" title="Searched payments" target="order 4512" description="0.4s">
        <Text
          size="xsmall"
          weight="semibold"
          textTransform="uppercase"
          color="surface.text.gray.muted"
        >
          Output
        </Text>
        <Text size="small">Found pay_Qx81Lm2, captured</Text>
      </TraceItem>
      <TraceItem status="running" title="Checking" target="refund eligibility" />
      <TraceItem status="pending" title="Preparing" target="refund for pay_Qx81Lm2" />
    </Trace>
  );
};

export default AgentSteps;
```

### A single step waiting for approval

```tsx
import React from 'react';
import { TraceItem, Text } from '@razorpay/blade/components';

const ApprovalStep = () => {
  return (
    <TraceItem status="approval" title="Wants to create a refund" target="order 4512">
      <Text size="small" weight="medium">
        Waiting for your approval above the chat input.
      </Text>
    </TraceItem>
  );
};

export default ApprovalStep;
```
