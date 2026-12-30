import React from 'react';
import type { StoryFn, Meta } from '@storybook/react-vite';
import { within, userEvent } from 'storybook/test';
import { Questionnaire as QuestionnaireComponent } from './Questionnaire';
import type { QuestionnaireProps, QuestionnaireQuestion, QuestionnaireValue } from './types';
import { Box } from '~components/Box';
import { getStyledPropsArgTypes } from '~components/Box/BaseBox/storybookArgTypes';
import { Button } from '~components/Button';
import { Heading, Text } from '~components/Typography';
import { Sandbox } from '~utils/storybook/Sandbox';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';

const refundQuestion: QuestionnaireQuestion = {
  name: 'refund',
  title: 'Which payments should Ray refund?',
  options: [
    { value: 'today', title: 'Only today’s failed payments', isSuggested: true },
    { value: 'week', title: 'All failed payments this week' },
    { value: 'pick', title: 'Let me pick each one' },
  ],
};

const noticeQuestion: QuestionnaireQuestion = {
  name: 'notices',
  title: 'Which notices should Ray send?',
  description: 'Pick all that apply.',
  selectionType: 'multiple',
  options: [
    { value: 'email', title: 'Email the customer' },
    { value: 'sms', title: 'SMS the customer' },
    { value: 'slack', title: 'Notify my team on Slack' },
  ],
};

const noteQuestion: QuestionnaireQuestion = {
  name: 'note',
  title: 'Anything Ray should tell the customers?',
  description: 'Ray adds this to the refund email.',
  placeholder: 'Type a short note',
};

const refundAnswer: QuestionnaireValue = { refund: { selectedValues: ['today'] } };
const noticeAnswer: QuestionnaireValue = { notices: { selectedValues: ['email', 'sms'] } };
const noteAnswer: QuestionnaireValue = {
  note: { selectedValues: [], text: 'Refunds reach the bank in 5 to 7 days.' },
};
const allAnswers: QuestionnaireValue = { ...refundAnswer, ...noticeAnswer, ...noteAnswer };

const noop = (): void => undefined;

const Page = (): React.ReactElement => {
  return (
    <StoryPageWrapper
      componentName="Questionnaire"
      componentDescription="Questionnaire is a short form an AI agent asks the user to fill in, one question at a time. Picking a row of a single choice answers it and moves on. Multiple choice and written answers have a Submit button."
      apiDecisionLink={null}
      figmaURL="https://www.figma.com/design/jubmQL9Z8V7881ayUD95ps/Blade-DSL?node-id=129578-8940"
    >
      <Heading size="large">Usage</Heading>
      <Sandbox>
        {`
          import React from "react";
          import { Questionnaire } from "@razorpay/blade/components";

          const questions = [
            {
              name: "refund",
              title: "Which payments should Ray refund?",
              isRequired: true,
              options: [
                { value: "today", title: "Only today's failed payments", isSuggested: true },
                { value: "week", title: "All failed payments this week" },
              ],
            },
            {
              name: "notices",
              title: "Which notices should Ray send?",
              selectionType: "multiple",
              options: [
                { value: "email", title: "Email the customer" },
                { value: "sms", title: "SMS the customer" },
              ],
            },
          ];

          function App() {
            const [status, setStatus] = React.useState("ready");

            return (
              <Questionnaire
                questions={questions}
                status={status}
                onSubmit={({ value }) => {
                  setStatus("submitted");
                  // send \`value\` to the agent here, then set "answered" or "error"
                  setTimeout(() => setStatus("answered"), 1500);
                }}
              />
            );
          }

          export default App;
        `}
      </Sandbox>
    </StoryPageWrapper>
  );
};

export default {
  title: 'Components/Questionnaire',
  component: QuestionnaireComponent,
  tags: ['autodocs'],
  args: {
    questions: [refundQuestion, noticeQuestion, noteQuestion],
    status: 'ready',
  },
  argTypes: {
    onSubmit: { action: 'onSubmit' },
    onChange: { action: 'onChange' },
    ...getStyledPropsArgTypes(),
  },
  parameters: {
    docs: {
      page: Page,
    },
  },
} as Meta<QuestionnaireProps>;

const QuestionnaireTemplate: StoryFn<typeof QuestionnaireComponent> = (args) => (
  <Box maxWidth="480px">
    <QuestionnaireComponent {...args} />
  </Box>
);

export const Questionnaire = QuestionnaireTemplate.bind({});
Questionnaire.storyName = 'Questionnaire';

type StateExample = { label: string } & Omit<QuestionnaireProps, 'onSubmit'>;

const Examples = ({ examples }: { examples: StateExample[] }): React.ReactElement => (
  <Box display="flex" flexDirection="column" gap="spacing.8" maxWidth="480px">
    {examples.map(({ label, ...props }) => (
      <Box key={label} display="flex" flexDirection="column" gap="spacing.3">
        <Text size="small" color="surface.text.gray.muted">
          {label}
        </Text>
        <QuestionnaireComponent {...props} onSubmit={noop} />
      </Box>
    ))}
  </Box>
);

export const SingleChoice: StoryFn<typeof QuestionnaireComponent> = () => (
  <Examples
    examples={[
      { label: 'Ready', questions: [refundQuestion, noticeQuestion] },
      {
        label: 'Sending',
        questions: [refundQuestion],
        defaultValue: refundAnswer,
        status: 'submitted',
      },
      {
        label: 'Sending failed',
        questions: [refundQuestion],
        defaultValue: refundAnswer,
        status: 'error',
      },
      {
        label: 'Answered',
        questions: [refundQuestion],
        defaultValue: refundAnswer,
        status: 'answered',
      },
    ]}
  />
);
SingleChoice.storyName = 'Single choice';

export const MultipleChoice: StoryFn<typeof QuestionnaireComponent> = () => (
  <Examples
    examples={[
      { label: 'Ready', questions: [noticeQuestion] },
      { label: 'Picked', questions: [noticeQuestion], defaultValue: noticeAnswer },
      {
        label: 'Sending',
        questions: [noticeQuestion],
        defaultValue: noticeAnswer,
        status: 'submitted',
      },
      {
        label: 'Sending failed',
        questions: [noticeQuestion],
        defaultValue: noticeAnswer,
        status: 'error',
      },
      {
        label: 'Answered',
        questions: [noticeQuestion],
        defaultValue: noticeAnswer,
        status: 'answered',
      },
    ]}
  />
);
MultipleChoice.storyName = 'Multiple choice';

export const WrittenAnswer: StoryFn<typeof QuestionnaireComponent> = () => (
  <Examples
    examples={[
      { label: 'Ready', questions: [noteQuestion] },
      { label: 'Written', questions: [noteQuestion], defaultValue: noteAnswer },
      {
        label: 'Sending',
        questions: [noteQuestion],
        defaultValue: noteAnswer,
        status: 'submitted',
      },
      {
        label: 'Sending failed',
        questions: [noteQuestion],
        defaultValue: noteAnswer,
        status: 'error',
      },
      {
        label: 'Answered',
        questions: [noteQuestion],
        defaultValue: noteAnswer,
        status: 'answered',
      },
    ]}
  />
);
WrittenAnswer.storyName = 'Written answer';

export const RequiredLeftEmpty: StoryFn<typeof QuestionnaireComponent> = () => (
  <Examples
    examples={[
      { label: 'Multiple choice', questions: [{ ...noticeQuestion, isRequired: true }] },
      { label: 'Written answer', questions: [{ ...noteQuestion, isRequired: true }] },
    ]}
  />
);
RequiredLeftEmpty.storyName = 'Required, submitted empty';
// the message shows only after an empty submit, so press Submit on both
RequiredLeftEmpty.play = async ({ canvasElement }) => {
  for (const button of within(canvasElement).getAllByRole('button', { name: 'Submit' })) {
    // eslint-disable-next-line no-await-in-loop
    await userEvent.click(button);
  }
};

export const Closed: StoryFn<typeof QuestionnaireComponent> = () => (
  <Examples
    examples={[
      { label: 'Closed', questions: [refundQuestion], status: 'closed' },
      {
        label: 'Closed, with your own text',
        questions: [refundQuestion],
        status: 'closed',
        closedText: 'Question closed: these payments were already refunded',
      },
    ]}
  />
);
Closed.storyName = 'Closed';

export const SomethingElse: StoryFn<typeof QuestionnaireComponent> = () => (
  <Examples
    examples={[
      {
        label: 'Single choice, written answer replaces the picked row',
        questions: [refundQuestion],
        defaultValue: { refund: { selectedValues: [], text: 'Only payments above ₹500' } },
      },
      {
        label: 'Multiple choice, written answer adds to the picked rows',
        questions: [noticeQuestion],
        defaultValue: { notices: { selectedValues: ['email'], text: 'Call the customer' } },
      },
      {
        label: 'The row grows with the text',
        questions: [refundQuestion],
        defaultValue: {
          refund: {
            selectedValues: [],
            text:
              'Only card payments above ₹500 that failed today, and leave out the ones the customer has already paid again.',
          },
        },
      },
      {
        label: 'Sending',
        questions: [refundQuestion],
        defaultValue: { refund: { selectedValues: [], text: 'Only payments above ₹500' } },
        status: 'submitted',
      },
    ]}
  />
);
SomethingElse.storyName = 'Something else, written';

export const AllAnswered: StoryFn<typeof QuestionnaireComponent> = () => (
  <Examples
    examples={[
      {
        label: 'Every question answered',
        questions: [refundQuestion, noticeQuestion, noteQuestion],
        defaultValue: allAnswers,
        status: 'answered',
      },
      {
        label: 'One question skipped',
        questions: [refundQuestion, noticeQuestion],
        defaultValue: refundAnswer,
        status: 'answered',
      },
    ]}
  />
);
AllAnswered.storyName = 'Answered, several questions';

export const LongText: StoryFn<typeof QuestionnaireComponent> = () => (
  <Box maxWidth="320px">
    <QuestionnaireComponent
      questions={[
        {
          name: 'settlement',
          title: 'Which settlements should Ray match against the bank statement for October?',
          description: 'Ray can only read accounts you have already connected.',
          options: [
            {
              value: 'all',
              title: 'Every settlement from every connected bank account',
              description: 'Up to 1,284 settlements. This can take a few minutes.',
              isSuggested: true,
            },
            {
              value: 'large',
              title: 'Only settlements above ₹1,00,000',
              description: 'Up to 42 settlements',
            },
          ],
        },
        {
          ...noticeQuestion,
          options: [
            {
              value: 'email',
              title: 'Email every customer whose payment failed',
              description: 'Ray sends it from your support address.',
              isSuggested: true,
            },
            { value: 'sms', title: 'SMS the customer' },
          ],
        },
      ]}
      onSubmit={noop}
    />
  </Box>
);
LongText.storyName = 'Long text wraps, with descriptions';

const FlowExample = ({ failFirst }: { failFirst: boolean }): React.ReactElement => {
  const [attempt, setAttempt] = React.useState(1);
  const [status, setStatus] = React.useState<QuestionnaireProps['status']>('ready');
  const [run, setRun] = React.useState(0);

  // stands in for the request that sends the answers to the agent
  React.useEffect(() => {
    if (status !== 'submitted') return undefined;
    const timer = setTimeout(() => {
      setStatus(failFirst && attempt === 1 ? 'error' : 'answered');
      setAttempt((current) => current + 1);
    }, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.5">
      <QuestionnaireComponent
        key={run}
        questions={[refundQuestion, { ...noticeQuestion, isRequired: true }, noteQuestion]}
        status={status}
        onSubmit={() => setStatus('submitted')}
      />
      <Box>
        <Button
          variant="tertiary"
          size="small"
          onClick={() => {
            setStatus('ready');
            setAttempt(1);
            setRun((current) => current + 1);
          }}
        >
          Start again
        </Button>
      </Box>
    </Box>
  );
};

export const FullFlow: StoryFn<typeof QuestionnaireComponent> = () => (
  <FlowExample failFirst={false} />
);
FullFlow.storyName = 'Full flow';

export const FullFlowWithFailure: StoryFn<typeof QuestionnaireComponent> = () => (
  <FlowExample failFirst />
);
FullFlowWithFailure.storyName = 'Full flow, first send fails';

export const Controlled: StoryFn<typeof QuestionnaireComponent> = () => {
  const [value, setValue] = React.useState<QuestionnaireValue>(noticeAnswer);
  const pickedCount = value.notices?.selectedValues.length ?? 0;
  return (
    <Box maxWidth="480px" display="flex" flexDirection="column" gap="spacing.5">
      <QuestionnaireComponent
        questions={[noticeQuestion]}
        value={value}
        onChange={({ value: next }) => setValue(next)}
        onSubmit={noop}
      />
      <Text size="small" color="surface.text.gray.muted">
        {pickedCount} picked
      </Text>
    </Box>
  );
};
Controlled.storyName = 'Controlled';
