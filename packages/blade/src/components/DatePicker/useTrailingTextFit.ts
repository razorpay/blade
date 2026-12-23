import React from 'react';
import { getInputContentWidth, getTextWidth } from './trailingTextFit';
import { useIsomorphicLayoutEffect } from '~utils/useIsomorphicLayoutEffect';
import { useCallbackRef } from '~utils/useCallbackRef';

type UseTrailingTextFitProps = {
  /**
   * The input that holds `text` as its value
   */
  inputRef: React.RefObject<HTMLInputElement | null>;
  /**
   * The input's value, which must always show in full when it can
   */
  text: string;
  /**
   * The trailing text, shown beside `text` only when both fit
   */
  trailingText: string;
  isEnabled: boolean;
};

/**
 * Decides whether trailing text (the compact display's date) fits beside the input's text.
 *
 * The trailing text is shown whole or not at all, never cut: it hides when the full input text
 * would no longer fit beside it. This is measured from the content, not decided at a fixed width,
 * and re-measured whenever the input resizes.
 *
 * How: while the trailing text is shown, the input's text room is measured as is. Once it is
 * hidden, the room it took is the difference between the two layouts, so showing it again is
 * decided without a round trip through the DOM (and without flicker, as layout effects and resize
 * observers run before paint).
 */
const useTrailingTextFit = ({
  inputRef,
  text,
  trailingText,
  isEnabled,
}: UseTrailingTextFitProps): {
  isTrailingVisible: boolean;
  trailingRef: React.RefObject<HTMLDivElement>;
} => {
  const [isTrailingVisible, setIsTrailingVisible] = React.useState(true);
  const trailingRef = React.useRef<HTMLDivElement>(null);
  // Text room while the trailing text is shown
  const shownContentWidth = React.useRef<number | null>(null);
  // Room the trailing text takes from the input, learnt once it has been hidden
  const trailingWidth = React.useRef<number | null>(null);

  // What is shown changed: measure again from scratch, starting from the trailing text shown
  useIsomorphicLayoutEffect(() => {
    shownContentWidth.current = null;
    trailingWidth.current = null;
    setIsTrailingVisible(true);
  }, [text, trailingText, isEnabled]);

  const evaluate = React.useCallback((): void => {
    const input = inputRef.current;
    if (!isEnabled || !trailingText || !input) return;

    const contentWidth = getInputContentWidth(input);
    const textWidth = getTextWidth(text, input);
    // Read the DOM rather than state: a re-measure may run before a pending state update renders
    const isShownInDom = Boolean(trailingRef.current);

    if (isShownInDom) {
      shownContentWidth.current = contentWidth;
      setIsTrailingVisible(textWidth <= contentWidth);
      return;
    }

    if (trailingWidth.current === null && shownContentWidth.current !== null) {
      trailingWidth.current = Math.max(0, contentWidth - shownContentWidth.current);
    }
    setIsTrailingVisible(
      trailingWidth.current === null ? true : textWidth + trailingWidth.current <= contentWidth,
    );
  }, [inputRef, isEnabled, text, trailingText]);

  useIsomorphicLayoutEffect(() => {
    evaluate();
  }, [evaluate, isTrailingVisible]);

  // Observe the input only while the trailing text is in use. A stable callback keeps one
  // observer for as long as it is enabled.
  const onInputResize = useCallbackRef(evaluate);
  useIsomorphicLayoutEffect(() => {
    const input = inputRef.current;
    if (!isEnabled || !input || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => onInputResize());
    observer.observe(input);
    return () => observer.disconnect();
  }, [inputRef, isEnabled, onInputResize]);

  return { isTrailingVisible: isEnabled && isTrailingVisible, trailingRef };
};

export { useTrailingTextFit };
