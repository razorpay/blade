## Component Name

Plan

## Description

Plan shows the steps an AI agent intends to take and how far it has got. Its header shows a blue star while the agent works through it (`isStreaming`) and a blue dot once done, then the title and a count such as "· 2 of 4 done". Pressing the header folds or opens a checklist of `QueueItem` steps, each marked to do (dashed ring), in progress (turning arc) or done (grey check).

## Important Constraints

- Children must be `QueueItem`s. The count in the header is worked out from their `status`, so keep each step's status up to date rather than writing the count yourself.
- A plan starts running as soon as it appears: there is no start or pause button. Interrupt it from the chat input's stop button.
- Steps that move money, such as creating refunds, need the user's approval before they run; show that approval separately and enforce it on the server, not through the plan.
- The plan starts open; pass `defaultIsExpanded={false}` to start folded, or `isExpanded` with `onExpandChange` to control it.

## TypeScript Types

```typescript
type PlanProps = {
  /**
   * What the plan is for, such as "Plan: refund today's failed payments"
   */
  title: string;
  /**
   * The plan's steps, as QueueItems. The header counts how many are completed.
   */
  children: React.ReactElement<QueueItemProps> | React.ReactElement<QueueItemProps>[];
  /**
   * Whether the agent is still working through the plan: blue star and blue title. Otherwise a blue dot.
   * @default false
   */
  isStreaming?: boolean;
  /**
   * Whether the steps are open. Pass it with onExpandChange to control the plan.
   */
  isExpanded?: boolean;
  /**
   * Whether the steps start open when uncontrolled
   * @default true
   */
  defaultIsExpanded?: boolean;
  /**
   * Called when the header is pressed to open or fold the steps
   */
  onExpandChange?: ({ isExpanded }: { isExpanded: boolean }) => void;
  testID?: string;
} & StyledPropsBlade &
  DataAnalyticsAttribute;

type QueueItemProps = {
  /**
   * What the step is, such as "Create refunds"
   */
  title: string;
  /**
   * pending: to do. running: in progress. completed: done.
   * @default 'pending'
   */
  status?: 'pending' | 'running' | 'completed';
  testID?: string;
} & DataAnalyticsAttribute;
```

## Usage Guidelines

**Do**

- Use Plan when the agent lays out its steps before doing them, so the user can follow along.
- Mark exactly one step `running` while the agent works, and set `isStreaming` until every step is done.
- Keep step titles short and written as actions, such as "Create refunds".

**Don't**

- Don't use Plan for a log of what already happened; use `Trace`.
- Don't put components other than `QueueItem` inside a Plan.

## Examples

### Agent working through a plan

```tsx
import React from 'react';
import { Plan, QueueItem } from '@razorpay/blade/components';

const RefundPlan = () => {
  return (
    <Plan title="Plan: refund today's failed payments" isStreaming>
      <QueueItem status="completed" title="Find failed payments from today" />
      <QueueItem status="completed" title="Check refund eligibility" />
      <QueueItem status="running" title="Create refunds" />
      <QueueItem title="Email customers" />
    </Plan>
  );
};

export default RefundPlan;
```

### Finished plan, folded

```tsx
import React from 'react';
import { Plan, QueueItem } from '@razorpay/blade/components';

const FinishedPlan = () => {
  return (
    <Plan title="Plan: refund today's failed payments" defaultIsExpanded={false}>
      <QueueItem status="completed" title="Find failed payments from today" />
      <QueueItem status="completed" title="Create refunds" />
    </Plan>
  );
};

export default FinishedPlan;
```
