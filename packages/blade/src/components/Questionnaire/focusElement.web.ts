import type { Focusable } from './types';

const focusElement = (element: Focusable | null): void => element?.focus?.();

/**
 * Whether focus is still in the card, or was dropped because the focused control went away. False
 * when the user is somewhere else, such as the chat input.
 */
const canMoveFocus = (card: Focusable | null): boolean => {
  const { activeElement, body } = document;
  return activeElement === body || Boolean((card as HTMLElement | null)?.contains(activeElement));
};

export { focusElement, canMoveFocus };
