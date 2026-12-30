/* eslint-disable import/no-extraneous-dependencies */
import React from 'react';
import type { StoryFn } from '@storybook/react-vite';
import { within, userEvent, waitFor, expect } from 'storybook/test';
import { Trace, TraceItem } from '../';
import { Box } from '~components/Box';
import { Text } from '~components/Typography';

const TraceWithDetails = (): React.ReactElement => (
  <Box maxWidth="480px">
    <Trace title="Explored 2 steps" description="0:12">
      <TraceItem status="completed" title="Searched payments" target="order 4512">
        <Text size="small">Found pay_Qx81Lm2, captured</Text>
      </TraceItem>
      <TraceItem status="running" title="Checking" target="refund eligibility" />
    </Trace>
  </Box>
);

const getBody = (toggle: HTMLElement): HTMLElement | null =>
  document.getElementById(toggle.getAttribute('aria-controls') ?? '');

// aria-hidden only mirrors the state, so also check the panel really opened to a height, or shut
const getBodyHeight = (toggle: HTMLElement): number =>
  getBody(toggle)?.getBoundingClientRect().height ?? 0;

export const OpenAndClose: StoryFn = () => <TraceWithDetails />;

OpenAndClose.play = async ({ canvasElement }) => {
  const { getByRole } = within(canvasElement);
  const listToggle = getByRole('button', { name: /Explored 2 steps/ });

  // starts folded
  await expect(listToggle).toHaveAttribute('aria-expanded', 'false');

  // opens the list of steps
  await userEvent.click(listToggle);
  await expect(listToggle).toHaveAttribute('aria-expanded', 'true');
  await waitFor(() => expect(getBody(listToggle)).toHaveAttribute('aria-hidden', 'false'));
  await waitFor(() => expect(getBodyHeight(listToggle)).toBeGreaterThan(0));

  // a step with details opens on its own; a step without details is not a button
  const stepToggle = getByRole('button', { name: /Searched payments/ });
  await expect(within(canvasElement).queryByRole('button', { name: /Checking/ })).toBeNull();
  await userEvent.click(stepToggle);
  await expect(stepToggle).toHaveAttribute('aria-expanded', 'true');
  await waitFor(() => expect(getBody(stepToggle)).toHaveAttribute('aria-hidden', 'false'));
  await waitFor(() => expect(getBodyHeight(stepToggle)).toBeGreaterThan(0));

  // closes the list again
  await userEvent.click(listToggle);
  await expect(listToggle).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(getBody(listToggle)).toHaveAttribute('aria-hidden', 'true'));
  await waitFor(() => expect(getBodyHeight(listToggle)).toBe(0));
};

export const KeyboardToggle: StoryFn = () => <TraceWithDetails />;

KeyboardToggle.play = async ({ canvasElement }) => {
  const { getByRole } = within(canvasElement);
  const listToggle = getByRole('button', { name: /Explored 2 steps/ });

  await userEvent.tab();
  await expect(listToggle).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await expect(listToggle).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard(' ');
  await expect(listToggle).toHaveAttribute('aria-expanded', 'false');

  // open the list again, then reach the step row from the keyboard
  await userEvent.keyboard('{Enter}');
  await expect(listToggle).toHaveAttribute('aria-expanded', 'true');
  const stepToggle = getByRole('button', { name: /Searched payments/ });
  await userEvent.tab();
  // The row's ring is `:focus-visible`, which needs trusted keyboard input Storybook cannot
  // synthesise (as in the SankeyChart interaction story). Focus is checked here; the jest suite
  // checks the ring itself.
  await expect(stepToggle).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await expect(stepToggle).toHaveAttribute('aria-expanded', 'true');
  await waitFor(() => expect(getBodyHeight(stepToggle)).toBeGreaterThan(0));
  await userEvent.keyboard(' ');
  await expect(stepToggle).toHaveAttribute('aria-expanded', 'false');
};

export default {
  title: 'Components/Interaction Tests/Trace',
  component: Trace,
  parameters: {
    controls: {
      disable: true,
    },
    a11y: { disable: true },
    essentials: { disable: true },
  },
};
