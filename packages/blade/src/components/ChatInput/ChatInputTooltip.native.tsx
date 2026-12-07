import type React from 'react';

/**
 * No tooltip on React Native: Blade's native Tooltip opens on tap, so a tap on Send would send
 * and show a tooltip at once. The buttons keep their accessible names.
 */
const ChatInputTooltip = ({
  children,
}: {
  content: string;
  children: React.ReactElement;
}): React.ReactElement => children;

export { ChatInputTooltip };
