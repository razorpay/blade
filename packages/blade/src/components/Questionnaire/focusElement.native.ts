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
 * The screen reader's position can't be read on React Native
 */
const canMoveFocus = (_card: Focusable | null): boolean => true;

export { focusElement, canMoveFocus };
