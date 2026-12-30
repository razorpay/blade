/* eslint-disable import/no-extraneous-dependencies */
import React from 'react';
import type { StoryFn } from '@storybook/react-vite';
import { within, userEvent, waitFor, expect, fn } from 'storybook/test';
import { Questionnaire } from '../';
import type { QuestionnaireProps } from '../';
import { noteQuestion, noticeQuestion, refundQuestion } from './questions';
import { Box } from '~components/Box';

const onSubmit = fn();

const Example = ({ questions }: Pick<QuestionnaireProps, 'questions'>): React.ReactElement => {
  const [status, setStatus] = React.useState<QuestionnaireProps['status']>('ready');
  return (
    <Box maxWidth="480px">
      <Questionnaire
        questions={questions}
        status={status}
        onSubmit={(event) => {
          onSubmit(event);
          setStatus('submitted');
          setTimeout(() => setStatus('answered'), 300);
        }}
      />
    </Box>
  );
};

export const AnswerWithMouse: StoryFn = () => (
  <Example questions={[refundQuestion, noticeQuestion, noteQuestion]} />
);

AnswerWithMouse.play = async ({ canvasElement }) => {
  onSubmit.mockClear();
  const { getByRole, findByRole, findByText } = within(canvasElement);

  await userEvent.click(getByRole('button', { name: /Only today/ }));
  await userEvent.click(await findByRole('checkbox', { name: 'SMS the customer' }));
  await userEvent.click(getByRole('checkbox', { name: 'Email the customer' }));
  await userEvent.click(getByRole('button', { name: 'Submit' }));
  await userEvent.type(await findByRole('textbox'), 'Sorry for the wait');
  await userEvent.click(getByRole('button', { name: 'Submit' }));

  await expect(onSubmit).toHaveBeenCalledTimes(1);
  await expect(onSubmit).toHaveBeenCalledWith({
    value: {
      refund: { selectedValues: ['today'] },
      notices: { selectedValues: ['email', 'sms'] },
      note: { selectedValues: [], text: 'Sorry for the wait' },
    },
  });
  await findByText('Email the customer, SMS the customer');
};

export const DoubleClickAnswersOnce: StoryFn = () => (
  <Example questions={[refundQuestion, { ...refundQuestion, name: 'second', title: 'Second' }]} />
);

DoubleClickAnswersOnce.play = async ({ canvasElement }) => {
  onSubmit.mockClear();
  const { getByRole, findByText } = within(canvasElement);
  await userEvent.dblClick(getByRole('button', { name: /Only today/ }));
  await findByText('2 of 2');
  await expect(onSubmit).not.toHaveBeenCalled();
};

export const AnswerWithNumberKeys: StoryFn = () => (
  <Example questions={[refundQuestion, noteQuestion]} />
);

AnswerWithNumberKeys.play = async ({ canvasElement }) => {
  onSubmit.mockClear();
  const { getByRole, findByRole } = within(canvasElement);

  // outside the card a number key does nothing
  await userEvent.keyboard('2');
  await expect(getByRole('button', { name: /Only today/ })).toBeVisible();

  getByRole('button', { name: /Only today/ }).focus();
  await userEvent.keyboard('2');

  // the next question's text box takes focus, and there a number is just text
  const textbox = await findByRole('textbox');
  await waitFor(() => expect(textbox).toHaveFocus());
  await userEvent.keyboard('2 days');
  await expect(textbox).toHaveValue('2 days');

  // Back keeps the answer and puts focus on the picked row
  await userEvent.click(getByRole('button', { name: 'Previous question' }));
  const pickedRow = await findByRole('button', { name: /All failed payments/ });
  await expect(pickedRow).toHaveAttribute('aria-pressed', 'true');
  await waitFor(() => expect(pickedRow).toHaveFocus());
};

export const WriteInSomethingElse: StoryFn = () => <Example questions={[refundQuestion]} />;

WriteInSomethingElse.play = async ({ canvasElement }) => {
  onSubmit.mockClear();
  const { getByRole, findByText } = within(canvasElement);
  const field = getByRole('textbox', { name: 'Something else' });

  // a long answer makes the row taller instead of scrolling inside it
  const oneLine = field.clientHeight;
  await userEvent.click(field);
  await userEvent.type(field, 'Only card payments above 500 rupees that failed today, not UPI');
  await expect(field.clientHeight).toBeGreaterThan(oneLine);
  await expect(field.scrollHeight).toBe(field.clientHeight);

  await userEvent.keyboard('{Enter}');
  await expect(onSubmit).toHaveBeenCalledTimes(1);
  await findByText(/^Only card payments/);
};

export const PressAnywhereInACheckboxRow: StoryFn = () => <Example questions={[noticeQuestion]} />;

PressAnywhereInACheckboxRow.play = async ({ canvasElement }) => {
  const { getByRole } = within(canvasElement);
  const checkbox = getByRole('checkbox', { name: 'Email the customer' });
  const row = checkbox.closest('label')!.parentElement!.parentElement!;
  const { left, top, right, bottom } = row.getBoundingClientRect();
  // each corner of the row belongs to the checkbox's label
  for (const [x, y] of [
    [left + 4, top + 4],
    [right - 4, bottom - 4],
  ]) {
    // eslint-disable-next-line no-await-in-loop
    await expect(document.elementFromPoint(x, y)).toBe(checkbox.closest('label'));
  }
};

export const RequiredSubmittedEmpty: StoryFn = () => (
  <Example questions={[{ ...noticeQuestion, isRequired: true }]} />
);

RequiredSubmittedEmpty.play = async ({ canvasElement }) => {
  onSubmit.mockClear();
  const { getByRole, findByRole, queryByRole } = within(canvasElement);

  await expect(queryByRole('button', { name: 'Skip' })).toBeNull();
  await userEvent.click(getByRole('button', { name: 'Submit' }));
  await expect(await findByRole('alert')).toHaveTextContent('Choose at least one option');
  const first = getByRole('checkbox', { name: 'Email the customer' });
  await waitFor(() => expect(first).toHaveFocus());
  await expect(onSubmit).not.toHaveBeenCalled();

  await userEvent.click(first);
  await waitFor(() => expect(queryByRole('alert')).toBeNull());
};

export default {
  title: 'Components/Interaction Tests/Questionnaire',
  component: Questionnaire,
  parameters: {
    controls: {
      disable: true,
    },
    a11y: { disable: true },
    essentials: { disable: true },
  },
};
