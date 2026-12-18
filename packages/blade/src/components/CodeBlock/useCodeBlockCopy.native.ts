import { useCodeBlockCopied } from './useCodeBlockCopied';
import type { CodeBlockCopy, CodeBlockProps } from './types';

/**
 * React Native has no clipboard in Blade, so copying is the product's job: the button only shows
 * when `onCopy` is set, and pressing it calls `onCopy` and shows the check mark for a moment.
 */
const useCodeBlockCopy = ({
  code,
  onCopy,
}: Pick<CodeBlockProps, 'code' | 'onCopy'>): CodeBlockCopy => {
  const { isCopied, showCopied } = useCodeBlockCopied();

  const copy = (): void => {
    onCopy?.({ code });
    showCopied();
  };

  return { canCopy: Boolean(onCopy), isCopied, copy };
};

export { useCodeBlockCopy };
