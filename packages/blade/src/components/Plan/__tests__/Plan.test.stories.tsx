/* eslint-disable import/no-extraneous-dependencies */
import React from 'react';
import type { StoryFn } from '@storybook/react-vite';
import { within, userEvent, waitFor, expect } from 'storybook/test';
import { Plan } from '../';
import { QueueItem } from '~components/Queue';
import { Box } from '~components/Box';

const DonePlan = (): React.ReactElement => (
  <Box maxWidth="480px">
    <Plan title="Plan: refund today’s failed payments">
      <QueueItem status="completed" title="Find failed payments from today" />
      <QueueItem status="completed" title="Create refunds" />
    </Plan>
  </Box>
);

const getSteps = (header: HTMLElement): HTMLElement | null =>
  document.getElementById(header.getAttribute('aria-controls') ?? '');

// aria-hidden only mirrors the state, so also check the steps really opened to a height, or shut
const getStepsHeight = (header: HTMLElement): number =>
  getSteps(header)?.getBoundingClientRect().height ?? 0;

export const FoldAndOpen: StoryFn = () => <DonePlan />;

FoldAndOpen.play = async ({ canvasElement }) => {
  const { getByRole } = within(canvasElement);
  const header = getByRole('button', { name: /Plan: refund/ });

  await expect(header).toHaveAttribute('aria-expanded', 'true');
  await waitFor(() => expect(getStepsHeight(header)).toBeGreaterThan(0));

  await userEvent.click(header);
  await expect(header).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(getStepsHeight(header)).toBe(0));

  await userEvent.click(header);
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  await waitFor(() => expect(getStepsHeight(header)).toBeGreaterThan(0));
};

export const KeyboardToggle: StoryFn = () => <DonePlan />;

KeyboardToggle.play = async ({ canvasElement }) => {
  const { getByRole } = within(canvasElement);
  const header = getByRole('button', { name: /Plan: refund/ });

  await userEvent.tab();
  await expect(header).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await expect(header).toHaveAttribute('aria-expanded', 'false');
  await userEvent.keyboard(' ');
  await expect(header).toHaveAttribute('aria-expanded', 'true');
};

export default {
  title: 'Components/Interaction Tests/Plan',
  component: Plan,
  parameters: {
    controls: {
      disable: true,
    },
    a11y: { disable: true },
    essentials: { disable: true },
  },
};
