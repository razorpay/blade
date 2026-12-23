import type React from 'react';
import { AccessibilityInfo, findNodeHandle } from 'react-native';
import type { Focusable } from './types';

/**
 * Moves the screen reader only. Focusing a text field would open the keyboard unasked.
 */
const focusElement = (element: Focusable | null): void => {
  const reactTag = findNodeHandle((element as unknown) as React.Component | null);
  if (reactTag) AccessibilityInfo.setAccessibilityFocus(reactTag);
};

/**
 * Always false when the status changes on React Native. The screen reader's position can't be read
 * there, so moving it could pull the user away from somewhere else, such as the chat input. A
 * failed send and a closed question are announced instead.
 */
const canMoveFocus = (_card: Focusable | null): boolean => false;

export { focusElement, canMoveFocus };
