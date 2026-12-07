import React from 'react';
import { ChatInputButton } from './ChatInputButton';
import { ChatInputTooltip } from './ChatInputTooltip';
import type { ChatInputProps, ChatInputStatus } from './types';
import BaseButton from '~components/Button/BaseButton';
import {
  ArrowRightIcon,
  ArrowUpIcon,
  RotateCounterClockWiseIcon,
  StopCircleIcon,
} from '~components/Icons';

type ChatInputSubmitProps = {
  status: ChatInputStatus;
  /**
   * No text and no file
   */
  isEmpty: boolean;
  /**
   * Nothing to send, or a file that is uploading or failed
   */
  isSubmitDisabled: boolean;
  isDisabled: boolean;
  /**
   * `small` (32 px) in the toolbar and the floating row, `xsmall` (28 px) in the small row
   */
  size: 'small' | 'xsmall';
  onSubmit: () => void;
  sendIconDirection: NonNullable<ChatInputProps['sendIconDirection']>;
  /**
   * Sends the message that failed again
   */
  onRetry: () => void;
  /**
   * False when there is nothing Retry could send, or no `onSubmit` to send it with
   */
  canRetry: boolean;
  onStop?: () => void;
};

/**
 * The button at the end of ChatInput, by `status`: Send, Stop or Retry. On web each one has a
 * tooltip with the same text as its accessible name.
 */
const ChatInputSubmit = ({
  status,
  isEmpty,
  isSubmitDisabled,
  isDisabled,
  size,
  onSubmit,
  sendIconDirection,
  onRetry,
  canRetry,
  onStop,
}: ChatInputSubmitProps): React.ReactElement => {
  // Stop from the moment the message is sent, as chat apps and the AI SDK examples do, so a
  // request that hasn't started streaming yet can be cancelled too
  if (status === 'streaming' || status === 'submitted') {
    return (
      // a quiet ghost button, like the "+", so a long reply doesn't keep a black button in view
      <ChatInputButton
        icon={StopCircleIcon}
        size={size}
        accessibilityLabel="Stop"
        // without onStop there is nothing to stop, so don't offer a button that does nothing
        isDisabled={isDisabled || !onStop}
        onClick={() => onStop?.()}
      />
    );
  }

  if (status === 'error') {
    return (
      <ChatInputTooltip content="Retry">
        <BaseButton
          variant="secondary"
          color="negative"
          size={size}
          icon={RotateCounterClockWiseIcon}
          accessibilityProps={{ label: 'Retry' }}
          onClick={onRetry}
          // like Stop, don't offer a Retry that does nothing
          isDisabled={isDisabled || !canRetry}
        />
      </ChatInputTooltip>
    );
  }

  // Send always shows, so people can see what Enter does. While the box is empty it is the
  // disabled secondary button. With text or a file it is the black primary button; a file that is
  // uploading or failed keeps it black but disabled.
  return (
    <ChatInputTooltip content="Send">
      <BaseButton
        variant={isEmpty ? 'secondary' : 'primary'}
        color={isEmpty ? 'primary' : 'neutral'}
        size={size}
        icon={sendIconDirection === 'right' ? ArrowRightIcon : ArrowUpIcon}
        accessibilityProps={{ label: 'Send' }}
        onClick={onSubmit}
        isDisabled={isDisabled || isSubmitDisabled}
      />
    </ChatInputTooltip>
  );
};

export { ChatInputSubmit };
export type { ChatInputSubmitProps };
