import type { StoryFn, Meta } from '@storybook/react-vite';
import React from 'react';
import type { TraceProps, TraceItemProps } from './types';
import { Trace as TraceComponent } from './Trace';
import { TraceItem } from './TraceItem';
import { Box } from '~components/Box';
import { Code, Heading, Text } from '~components/Typography';
import { Sandbox } from '~utils/storybook/Sandbox';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import { getStyledPropsArgTypes } from '~components/Box/BaseBox/storybookArgTypes';

const Page = (): React.ReactElement => {
  return (
    <StoryPageWrapper
      componentName="Trace"
      componentDescription="Trace is a titled, folded list of agent steps. Each step is a TraceItem: a status marker, what the agent did and what it acted on. Steps can open to show details such as output or an error."
      apiDecisionLink={null}
      figmaURL="https://www.figma.com/design/jubmQL9Z8V7881ayUD95ps/Blade-DSL?node-id=128214-15564"
    >
      <Heading size="large">Usage</Heading>
      <Sandbox>
        {`
          import { Trace, TraceItem } from "@razorpay/blade/components";

          function App() {
            return (
              <Trace title="Explored 3 steps" description="0:12" defaultIsExpanded>
                <TraceItem status="completed" title="Searched payments" target="order 4512" description="0.4s" />
                <TraceItem status="running" title="Checking" target="refund eligibility" />
                <TraceItem status="pending" title="Preparing" target="refund for pay_Qx81Lm2" />
              </Trace>
            );
          }

          export default App;
        `}
      </Sandbox>
    </StoryPageWrapper>
  );
};

export default {
  title: 'Components/Trace',
  component: TraceComponent,
  tags: ['autodocs'],
  args: {
    title: 'Explored 3 steps',
    description: '0:12',
    defaultIsExpanded: true,
  },
  argTypes: getStyledPropsArgTypes(),
  parameters: {
    docs: {
      page: Page,
    },
  },
} as Meta<TraceProps>;

// Stand-in for the details until Blade has a Code Block component
const Output = ({
  label,
  children,
  isError,
}: {
  label: string;
  children: string;
  isError?: boolean;
}): React.ReactElement => (
  <Box display="flex" flexDirection="column" gap="spacing.2">
    {/* detail labels are small capitals, so they sit behind the step row above them */}
    <Text
      size="xsmall"
      weight="semibold"
      textTransform="uppercase"
      color={isError ? 'feedback.text.negative.intense' : 'surface.text.gray.muted'}
    >
      {label}
    </Text>
    <Box
      padding="spacing.4"
      borderRadius="medium"
      borderWidth="thin"
      borderColor="surface.border.gray.muted"
      backgroundColor="surface.background.gray.subtle"
    >
      <Code
        size="small"
        isHighlighted={false}
        color={isError ? 'feedback.text.negative.intense' : 'surface.text.gray.normal'}
      >
        {children}
      </Code>
    </Box>
  </Box>
);

const TraceTemplate: StoryFn<typeof TraceComponent> = (args) => (
  <Box maxWidth="480px">
    <TraceComponent {...args}>
      <TraceItem
        status="completed"
        title="Searched payments"
        target="order 4512"
        description="0.4s"
      >
        <Output label="Output">{'{ "payment_id": "pay_Qx81Lm2", "status": "captured" }'}</Output>
      </TraceItem>
      <TraceItem status="running" title="Checking" target="refund eligibility" />
      <TraceItem status="pending" title="Preparing" target="refund for pay_Qx81Lm2" />
    </TraceComponent>
  </Box>
);

export const Trace = TraceTemplate.bind({});
Trace.storyName = 'Trace';

export const Folded = TraceTemplate.bind({});
Folded.args = {
  defaultIsExpanded: false,
};

const itemStates: TraceItemProps[] = [
  { status: 'completed', title: 'Searched payments', target: 'order 4512', description: '0.4s' },
  { status: 'running', title: 'Searching payments', target: 'order 4512' },
  { status: 'error', title: 'Couldn’t create refund', target: 'order 4512' },
  { status: 'approval', title: 'Wants to create a refund', target: 'order 4512' },
  {
    type: 'thought',
    title: 'Checking the refund policy before creating the refund.',
  },
  { status: 'interrupted', title: 'Stopped', target: 'order 4512' },
  { status: 'pending', title: 'Preparing refund', target: 'order 4512' },
];

export const TraceItemStates: StoryFn<typeof TraceItem> = () => (
  <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.4">
    {itemStates.map((props) => (
      <TraceItem key={props.title} {...props} />
    ))}
  </Box>
);
TraceItemStates.storyName = 'TraceItem: states';

export const TraceItemWithDetails: StoryFn<typeof TraceItem> = () => (
  <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.4">
    <TraceItem
      status="completed"
      title="Searched payments"
      target="order 4512"
      description="0.4s"
      defaultIsExpanded
    >
      <Output label="Output">{'{ "payment_id": "pay_Qx81Lm2", "amount": 249900 }'}</Output>
    </TraceItem>
    <TraceItem
      status="approval"
      title="Wants to create a refund"
      target="order 4512"
      defaultIsExpanded
    >
      <Text size="small" weight="medium" color="surface.text.gray.normal">
        Waiting for your approval above the chat input.
      </Text>
    </TraceItem>
    <TraceItem status="error" title="Couldn’t create refund" target="order 4512" defaultIsExpanded>
      <Output label="Error" isError>
        Error: Payment is already refunded
      </Output>
    </TraceItem>
  </Box>
);
TraceItemWithDetails.storyName = 'TraceItem: with details';

export const Controlled: StoryFn<typeof TraceComponent> = (args) => {
  const [isExpanded, setIsExpanded] = React.useState(false);
  return (
    <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.4">
      <Text size="small">The list is {isExpanded ? 'open' : 'folded'}</Text>
      <TraceComponent
        {...args}
        defaultIsExpanded={undefined}
        isExpanded={isExpanded}
        onExpandChange={({ isExpanded: next }) => setIsExpanded(next)}
      >
        <TraceItem status="completed" title="Searched payments" target="order 4512" />
        <TraceItem status="completed" title="Checked" target="refund eligibility" />
        <TraceItem status="error" title="Couldn’t create refund" target="pay_Qx81Lm2" />
      </TraceComponent>
    </Box>
  );
};
