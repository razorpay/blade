import { useCodeBlockCopied } from './useCodeBlockCopied';
import type { CodeBlockCopy, CodeBlockProps } from './types';

/**
 * Copies the code to the clipboard, then calls `onCopy` and shows the check mark for a moment.
 */
const useCodeBlockCopy = ({
  code,
  onCopy,
}: Pick<CodeBlockProps, 'code' | 'onCopy'>): CodeBlockCopy => {
  const { isCopied, showCopied } = useCodeBlockCopied();

  const copy = (): void => {
    void navigator.clipboard
      ?.writeText(code)
      .then(() => {
        onCopy?.({ code });
        showCopied();
      })
      // The browser can refuse, such as on an insecure page or inside a frame without clipboard
      // access. Nothing was copied then, so there is no check mark and no onCopy.
      .catch(() => undefined);
  };

  return { canCopy: true, isCopied, copy };
};

export { useCodeBlockCopy };
