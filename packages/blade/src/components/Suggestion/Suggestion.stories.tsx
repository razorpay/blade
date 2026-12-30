import type { StoryFn, Meta } from '@storybook/react-vite';
import React from 'react';
import type { SuggestionGroupProps } from './types';
import { Suggestion, SuggestionGroup as SuggestionGroupComponent } from './';
import { Box } from '~components/Box';
import { ChatMessage } from '~components/ChatMessage';
import { FileTextIcon, LinkIcon, RayIcon, XCircleIcon } from '~components/Icons';
import { Heading, Text } from '~components/Typography';
import { Sandbox } from '~utils/storybook/Sandbox';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import { getStyledPropsArgTypes } from '~components/Box/BaseBox/storybookArgTypes';

const prompts = [
  'Show today’s failed payments',
  'Why was my payout delayed?',
  'Create a payment link',
  'Settlement status for October',
];

const questions = [
  'Why is the netbanking pending?',
  'How do I initiate a refund for failed payment?',
  'What are the supported payment methods?',
];

const Page = (): React.ReactElement => {
  return (
    <StoryPageWrapper
      componentName="SuggestionGroup"
      componentDescription="Suggestions are ready-made prompts the user sends with one press. SuggestionGroup shows them as a line of chips that scrolls sideways, chips that wrap, or numbered rows."
      apiDecisionLink={null}
      figmaURL="https://www.figma.com/design/jubmQL9Z8V7881ayUD95ps/Blade-DSL?node-id=127835-2884"
    >
      <Heading size="large">Usage</Heading>
      <Sandbox>
        {`
          import { SuggestionGroup, Suggestion } from "@razorpay/blade/components";

          function App() {
            return (
              <SuggestionGroup
                layout="wrap"
                onSuggestionClick={({ value }) => console.log('send', value)}
              >
                <Suggestion>Show today’s failed payments</Suggestion>
                <Suggestion>Why was my payout delayed?</Suggestion>
                <Suggestion value="Create a payment link for ₹500">Create a payment link</Suggestion>
              </SuggestionGroup>
            );
          }

          export default App;
        `}
      </Sandbox>
    </StoryPageWrapper>
  );
};

export default {
  title: 'Components/SuggestionGroup',
  component: SuggestionGroupComponent,
  tags: ['autodocs'],
  args: {
    layout: 'scroll',
    isDisabled: false,
    accessibilityLabel: 'Suggested prompts',
  },
  argTypes: getStyledPropsArgTypes(),
  parameters: {
    docs: {
      page: Page,
    },
  },
} as Meta<SuggestionGroupProps>;

const SuggestionGroupTemplate: StoryFn<typeof SuggestionGroupComponent> = (args) => {
  const [sent, setSent] = React.useState('');
  return (
    <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.5">
      <SuggestionGroupComponent {...args} onSuggestionClick={({ value }) => setSent(value)}>
        {prompts.map((prompt) => (
          <Suggestion key={prompt}>{prompt}</Suggestion>
        ))}
      </SuggestionGroupComponent>
      <Text size="small" color="surface.text.gray.muted">
        {sent ? `Sent: ${sent}` : 'Press a suggestion to send it'}
      </Text>
    </Box>
  );
};

export const SuggestionGroup = SuggestionGroupTemplate.bind({});
SuggestionGroup.storyName = 'SuggestionGroup';

export const Layouts: StoryFn<typeof SuggestionGroupComponent> = () => (
  <Box display="flex" flexDirection="column" gap="spacing.8" maxWidth="480px">
    {(['scroll', 'wrap'] as const).map((layout) => (
      <Box key={layout} display="flex" flexDirection="column" gap="spacing.3">
        <Text size="small" color="surface.text.gray.muted">
          layout=&quot;{layout}&quot;
        </Text>
        <SuggestionGroupComponent layout={layout}>
          {prompts.map((prompt) => (
            <Suggestion key={prompt}>{prompt}</Suggestion>
          ))}
        </SuggestionGroupComponent>
      </Box>
    ))}
    <Box display="flex" flexDirection="column" gap="spacing.3" maxWidth="360px">
      <Text size="small" color="surface.text.gray.muted">
        layout=&quot;stack&quot;
      </Text>
      <SuggestionGroupComponent layout="stack">
        {questions.map((question) => (
          <Suggestion key={question}>{question}</Suggestion>
        ))}
      </SuggestionGroupComponent>
    </Box>
  </Box>
);
Layouts.storyName = 'Layouts';

export const InChatMessage: StoryFn<typeof SuggestionGroupComponent> = () => (
  <Box maxWidth="400px">
    <ChatMessage
      senderType="other"
      leading={<RayIcon size="large" color="surface.icon.onSea.onSubtle" />}
      footerActions={
        <SuggestionGroupComponent layout="stack">
          {questions.map((question) => (
            <Suggestion key={question}>{question}</Suggestion>
          ))}
        </SuggestionGroupComponent>
      }
    >
      How can I help you next?
    </ChatMessage>
  </Box>
);
InChatMessage.storyName = 'In a chat message';

export const WithIconsAndValues: StoryFn<typeof SuggestionGroupComponent> = () => {
  const [sent, setSent] = React.useState('');
  return (
    <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.5">
      <SuggestionGroupComponent layout="wrap" onSuggestionClick={({ value }) => setSent(value)}>
        <Suggestion icon={XCircleIcon} value="List payments that failed today">
          Failed payments
        </Suggestion>
        <Suggestion icon={LinkIcon} value="Create a payment link for ₹500">
          Payment link
        </Suggestion>
        <Suggestion icon={FileTextIcon} value="Show the settlement report for October">
          October settlements
        </Suggestion>
      </SuggestionGroupComponent>
      <Text size="small" color="surface.text.gray.muted">
        {sent ? `Sent: ${sent}` : 'Each chip sends a longer prompt than its label'}
      </Text>
    </Box>
  );
};
WithIconsAndValues.storyName = 'With icons and values';

export const Disabled: StoryFn<typeof SuggestionGroupComponent> = () => (
  <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.6">
    <SuggestionGroupComponent layout="wrap" isDisabled>
      {prompts.slice(0, 2).map((prompt) => (
        <Suggestion key={prompt}>{prompt}</Suggestion>
      ))}
    </SuggestionGroupComponent>
    <SuggestionGroupComponent layout="wrap">
      <Suggestion>{prompts[0]}</Suggestion>
      <Suggestion isDisabled>{prompts[1]}</Suggestion>
    </SuggestionGroupComponent>
  </Box>
);
Disabled.storyName = 'Disabled';

export const OnEachSurface: StoryFn<typeof SuggestionGroupComponent> = () => (
  <Box display="flex" flexDirection="column" gap="spacing.4" maxWidth="512px">
    {(['subtle', 'moderate', 'intense'] as const).map((level) => (
      <Box
        key={level}
        backgroundColor={`surface.background.gray.${level}`}
        borderWidth="thin"
        borderColor="surface.border.gray.muted"
        borderRadius="medium"
        padding="spacing.5"
        display="flex"
        flexDirection="column"
        gap="spacing.3"
      >
        <Text size="small" color="surface.text.gray.muted">
          surface.background.gray.{level}
        </Text>
        <SuggestionGroupComponent>
          {prompts.map((prompt) => (
            <Suggestion key={prompt}>{prompt}</Suggestion>
          ))}
        </SuggestionGroupComponent>
      </Box>
    ))}
  </Box>
);
OnEachSurface.storyName = 'Scroll fade on each surface';
