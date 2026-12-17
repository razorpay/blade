import React from 'react';
import { Tooltip } from '~components/Tooltip';

/**
 * Names ChatInput's icon buttons on hover and keyboard focus. Web only: see the native file.
 */
const ChatInputTooltip = ({
  content,
  children,
}: {
  content: string;
  children: React.ReactElement;
}): React.ReactElement => <Tooltip content={content}>{children}</Tooltip>;

export { ChatInputTooltip };
