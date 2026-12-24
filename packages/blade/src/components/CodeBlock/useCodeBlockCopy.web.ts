import React from 'react';
import { useCodeBlockCopied } from './useCodeBlockCopied';
import type { CodeBlockCopy, CodeBlockProps } from './types';

/**
 * Copies the code to the clipboard, then shows the check mark for a moment and calls `onCopy`.
 */
const useCodeBlockCopy = ({
  code,
  onCopy,
}: Pick<CodeBlockProps, 'code' | 'onCopy'>): CodeBlockCopy => {
  const { isCopied, showCopied } = useCodeBlockCopied();
  // Browsers leave out the clipboard on pages not served over https, so the button hides there.
  // It starts shown and is checked after mount, so the server and the first browser render match.
  const [canCopy, setCanCopy] = React.useState(true);
  React.useEffect(() => {
    setCanCopy(Boolean(navigator.clipboard));
  }, []);

  const copy = (): void => {
    void navigator.clipboard?.writeText(code).then(
      () => {
        // the code is copied, so the check mark shows even if the consumer's onCopy throws
        showCopied();
        onCopy?.({ code });
      },
      // The browser can refuse, such as inside a frame without clipboard access. Nothing was
      // copied then, so there is no check mark and no onCopy.
      () => undefined,
    );
  };

  return { canCopy, isCopied, copy };
};

export { useCodeBlockCopy };
