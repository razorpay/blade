/* eslint-disable import/no-extraneous-dependencies */
import React from 'react';
import type { StoryFn } from '@storybook/react-vite';
import { within, userEvent, waitFor, expect, fn } from 'storybook/test';
import { Suggestion, SuggestionGroup } from '../';
import { Box } from '~components/Box';

const prompts = [
  'Show today’s failed payments',
  'Why was my payout delayed?',
  'Create a payment link',
  'Settlement status for October',
];

const onSuggestionClick = fn();

const ScrollingSuggestions = (): React.ReactElement => (
  <Box maxWidth="320px">
    <SuggestionGroup onSuggestionClick={onSuggestionClick}>
      {prompts.map((prompt) => (
        <Suggestion key={prompt}>{prompt}</Suggestion>
      ))}
    </SuggestionGroup>
  </Box>
);

export const SendWithClick: StoryFn = () => <ScrollingSuggestions />;

SendWithClick.play = async ({ canvasElement }) => {
  const { getByRole } = within(canvasElement);
  onSuggestionClick.mockClear();

  await userEvent.click(getByRole('button', { name: prompts[1] }));
  await expect(onSuggestionClick).toHaveBeenCalledWith({ value: prompts[1] });
};

export const SendWithKeyboard: StoryFn = () => <ScrollingSuggestions />;

SendWithKeyboard.play = async ({ canvasElement }) => {
  const { getByRole } = within(canvasElement);
  onSuggestionClick.mockClear();
  const lastChip = getByRole('button', { name: prompts[3] });
  const scrollArea = lastChip.parentElement?.parentElement as HTMLElement;

  // the last chip starts hidden past the end, behind the fade
  await expect(scrollArea.scrollLeft).toBe(0);
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  await expect(lastChip).toHaveFocus();
  // focusing it scrolls it into view
  await waitFor(() => expect(scrollArea.scrollLeft).toBeGreaterThan(0));

  await userEvent.keyboard('{Enter}');
  await expect(onSuggestionClick).toHaveBeenCalledWith({ value: prompts[3] });
};

export default {
  title: 'Components/Interaction Tests/SuggestionGroup',
  component: SuggestionGroup,
  parameters: {
    controls: {
      disable: true,
    },
    a11y: { disable: true },
    essentials: { disable: true },
  },
};
