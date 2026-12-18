import React from 'react';
import { codeBlockCopiedDuration } from './codeBlockTokens';

/**
 * Whether the copy button shows its check mark. `showCopied` turns it on for a moment; pressing
 * copy again restarts the moment.
 */
const useCodeBlockCopied = (): { isCopied: boolean; showCopied: () => void } => {
  const [isCopied, setIsCopied] = React.useState(false);
  const resetTimer = React.useRef<ReturnType<typeof setTimeout>>();
  React.useEffect(() => () => clearTimeout(resetTimer.current), []);

  const showCopied = (): void => {
    setIsCopied(true);
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setIsCopied(false), codeBlockCopiedDuration);
  };

  return { isCopied, showCopied };
};

export { useCodeBlockCopied };
