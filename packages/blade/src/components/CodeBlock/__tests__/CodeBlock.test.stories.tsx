/* eslint-disable import/no-extraneous-dependencies */
import React from 'react';
import type { StoryFn } from '@storybook/react-vite';
import { within, userEvent, waitFor, expect, fn } from 'storybook/test';
import { CodeBlock } from '../';
import { Box } from '~components/Box';

const code = `curl https://api.razorpay.com/v1/payments \\
  -u key_id:key_secret`;

const onCopy = fn();

const CopyableCodeBlock = (): React.ReactElement => (
  <Box maxWidth="480px">
    <CodeBlock title="Fetch payments" language="bash" code={code} onCopy={onCopy} />
  </Box>
);

// The test browser may refuse real clipboard access, so stand in for it and put it back after
const stubClipboard = (): { writeText: ReturnType<typeof fn>; restore: () => void } => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const writeText = fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  return {
    writeText,
    restore: () => {
      if (original) {
        Object.defineProperty(navigator, 'clipboard', original);
      } else {
        // @ts-expect-error the stub is an own property, the real one lives on the prototype
        delete navigator.clipboard;
      }
    },
  };
};

export const CopyWithClick: StoryFn = () => <CopyableCodeBlock />;

CopyWithClick.play = async ({ canvasElement }) => {
  const { getByRole } = within(canvasElement);
  const clipboard = stubClipboard();
  onCopy.mockClear();

  try {
    await userEvent.click(getByRole('button', { name: 'Copy code' }));

    // copies the code exactly as given, then tells the consumer and shows "Copied"
    await expect(clipboard.writeText).toHaveBeenCalledWith(code);
    await waitFor(() => expect(onCopy).toHaveBeenCalledWith({ code }));
    await waitFor(() => expect(getByRole('button', { name: 'Copied' })).toBeInTheDocument());

    // goes back to "Copy code" after a moment
    await waitFor(() => expect(getByRole('button', { name: 'Copy code' })).toBeInTheDocument(), {
      timeout: 3000,
    });
  } finally {
    clipboard.restore();
  }
};

export const CopyWithKeyboard: StoryFn = () => <CopyableCodeBlock />;

CopyWithKeyboard.play = async ({ canvasElement }) => {
  const { getByRole } = within(canvasElement);
  const clipboard = stubClipboard();
  onCopy.mockClear();

  try {
    const copyButton = getByRole('button', { name: 'Copy code' });
    await userEvent.tab();
    await expect(copyButton).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    await expect(clipboard.writeText).toHaveBeenCalledWith(code);
    // only the icon changes, so the same button keeps focus while it says "Copied"
    await waitFor(() => expect(copyButton).toHaveAccessibleName('Copied'));
    await expect(copyButton).toHaveFocus();
  } finally {
    clipboard.restore();
  }
};

export default {
  title: 'Components/Interaction Tests/CodeBlock',
  component: CodeBlock,
  parameters: {
    controls: {
      disable: true,
    },
    a11y: { disable: true },
    essentials: { disable: true },
  },
};
