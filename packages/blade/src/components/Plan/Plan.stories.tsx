import type { StoryFn, Meta } from '@storybook/react-vite';
import React from 'react';
import type { PlanProps } from './types';
import { Plan as PlanComponent } from './Plan';
import { QueueItem } from '~components/Queue';
import type { QueueItemProps } from '~components/Queue';
import { Box } from '~components/Box';
import { Button } from '~components/Button';
import { Heading, Text } from '~components/Typography';
import { Sandbox } from '~utils/storybook/Sandbox';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import { getStyledPropsArgTypes } from '~components/Box/BaseBox/storybookArgTypes';

const steps = [
  'Find failed payments from today',
  'Check refund eligibility',
  'Create refunds',
  'Email customers',
];

const statusesAt = (doneCount: number): NonNullable<QueueItemProps['status']>[] =>
  steps.map((_, index) => {
    if (index < doneCount) return 'completed';
    if (index === doneCount) return 'running';
    return 'pending';
  });

// cut off on the second step
const interruptedStatuses = statusesAt(1).map((status) =>
  status === 'running' ? 'interrupted' : status,
);

const Page = (): React.ReactElement => {
  return (
    <StoryPageWrapper
      componentName="Plan"
      componentDescription="Plan shows the steps an AI agent intends to take and how far it has got. The header counts completed steps and folds the checklist of QueueItems below it."
      apiDecisionLink={null}
      figmaURL="https://www.figma.com/design/jubmQL9Z8V7881ayUD95ps/Blade-DSL?node-id=127832-2735"
    >
      <Heading size="large">Usage</Heading>
      <Sandbox>
        {`
          import { Plan, QueueItem } from "@razorpay/blade/components";

          function App() {
            return (
              <Plan title="Plan: refund today's failed payments" isStreaming>
                <QueueItem status="completed" title="Find failed payments from today" />
                <QueueItem status="completed" title="Check refund eligibility" />
                <QueueItem status="running" title="Create refunds" />
                <QueueItem title="Email customers" />
              </Plan>
            );
          }

          export default App;
        `}
      </Sandbox>
    </StoryPageWrapper>
  );
};

export default {
  title: 'Components/Plan',
  component: PlanComponent,
  tags: ['autodocs'],
  args: {
    title: 'Plan: refund today’s failed payments',
    isStreaming: true,
  },
  argTypes: getStyledPropsArgTypes(),
  parameters: {
    docs: {
      page: Page,
    },
  },
} as Meta<PlanProps>;

const PlanTemplate: StoryFn<typeof PlanComponent> = (args) => (
  <Box maxWidth="480px">
    <PlanComponent {...args}>
      {statusesAt(2).map((status, index) => (
        <QueueItem key={steps[index]} status={status} title={steps[index]} />
      ))}
    </PlanComponent>
  </Box>
);

export const Plan = PlanTemplate.bind({});
Plan.storyName = 'Plan';

export const States: StoryFn<typeof PlanComponent> = () => (
  <Box display="flex" flexDirection="column" gap="spacing.8" maxWidth="480px">
    <Box display="flex" flexDirection="column" gap="spacing.3">
      <Text size="small" color="surface.text.gray.muted">
        Running
      </Text>
      <PlanComponent title="Plan: refund today’s failed payments" isStreaming>
        {statusesAt(2).map((status, index) => (
          <QueueItem key={steps[index]} status={status} title={steps[index]} />
        ))}
      </PlanComponent>
    </Box>
    <Box display="flex" flexDirection="column" gap="spacing.3">
      <Text size="small" color="surface.text.gray.muted">
        Done, folded
      </Text>
      <PlanComponent title="Plan: refund today’s failed payments" defaultIsExpanded={false}>
        {steps.map((step) => (
          <QueueItem key={step} status="completed" title={step} />
        ))}
      </PlanComponent>
    </Box>
    <Box display="flex" flexDirection="column" gap="spacing.3">
      <Text size="small" color="surface.text.gray.muted">
        Done, open
      </Text>
      <PlanComponent title="Plan: refund today’s failed payments">
        {steps.map((step) => (
          <QueueItem key={step} status="completed" title={step} />
        ))}
      </PlanComponent>
    </Box>
    <Box display="flex" flexDirection="column" gap="spacing.3">
      <Text size="small" color="surface.text.gray.muted">
        Interrupted, folded
      </Text>
      <PlanComponent title="Plan: refund today’s failed payments" defaultIsExpanded={false}>
        {interruptedStatuses.map((status, index) => (
          <QueueItem key={steps[index]} status={status} title={steps[index]} />
        ))}
      </PlanComponent>
    </Box>
    <Box display="flex" flexDirection="column" gap="spacing.3">
      <Text size="small" color="surface.text.gray.muted">
        Interrupted, open
      </Text>
      <PlanComponent title="Plan: refund today’s failed payments">
        {interruptedStatuses.map((status, index) => (
          <QueueItem key={steps[index]} status={status} title={steps[index]} />
        ))}
      </PlanComponent>
    </Box>
  </Box>
);
States.storyName = 'Running, done and interrupted';

export const InterruptedByMessage: StoryFn<typeof PlanComponent> = () => {
  const [isInterrupted, setIsInterrupted] = React.useState(false);
  return (
    <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.5">
      <PlanComponent
        title={
          isInterrupted
            ? 'Plan from before your last message'
            : 'Plan: refund today’s failed payments'
        }
        isStreaming={!isInterrupted}
      >
        {(isInterrupted ? interruptedStatuses : statusesAt(1)).map((status, index) => (
          <QueueItem key={steps[index]} status={status} title={steps[index]} />
        ))}
      </PlanComponent>
      <Box>
        <Button
          variant="secondary"
          size="small"
          onClick={() => setIsInterrupted((current) => !current)}
        >
          {isInterrupted ? 'Start again' : 'Send a new message'}
        </Button>
      </Box>
    </Box>
  );
};
InterruptedByMessage.storyName = 'Interrupted by a new message';

export const AgentWorkingThrough: StoryFn<typeof PlanComponent> = () => {
  const [doneCount, setDoneCount] = React.useState(0);
  const isStreaming = doneCount < steps.length;

  React.useEffect(() => {
    if (!isStreaming) return undefined;
    const timer = setTimeout(() => setDoneCount((count) => count + 1), 1500);
    return () => clearTimeout(timer);
  }, [doneCount, isStreaming]);

  return (
    <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.5">
      <PlanComponent title="Plan: refund today’s failed payments" isStreaming={isStreaming}>
        {statusesAt(doneCount).map((status, index) => (
          <QueueItem key={steps[index]} status={status} title={steps[index]} />
        ))}
      </PlanComponent>
      <Box>
        <Button variant="secondary" size="small" onClick={() => setDoneCount(0)}>
          Run again
        </Button>
      </Box>
    </Box>
  );
};
AgentWorkingThrough.storyName = 'Agent working through a plan';

export const LongSteps: StoryFn<typeof PlanComponent> = () => (
  <Box maxWidth="320px">
    <PlanComponent title="Plan: reconcile October settlements" isStreaming>
      <QueueItem
        status="completed"
        title="Download the settlement report for October from every connected bank account"
      />
      <QueueItem
        status="running"
        title="Match each settlement to its payments and flag the ones that don't add up"
      />
      <QueueItem title="Summarise what's missing" />
    </PlanComponent>
  </Box>
);
LongSteps.storyName = 'Long steps wrap';

export const Controlled: StoryFn<typeof PlanComponent> = () => {
  const [isExpanded, setIsExpanded] = React.useState(false);
  return (
    <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.5">
      <PlanComponent
        title="Plan: refund today’s failed payments"
        isExpanded={isExpanded}
        onExpandChange={({ isExpanded: next }) => setIsExpanded(next)}
      >
        {steps.map((step) => (
          <QueueItem key={step} status="completed" title={step} />
        ))}
      </PlanComponent>
      <Text size="small" color="surface.text.gray.muted">
        {isExpanded ? 'Steps are open' : 'Steps are folded'}
      </Text>
    </Box>
  );
};
Controlled.storyName = 'Controlled';
