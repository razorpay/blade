import React from 'react';
import { Pressable } from 'react-native';
import type { PlanToggleProps } from './types';
import { makeAccessible } from '~utils/makeAccessible';

const fullWidth = { width: '100%' } as const;

/**
 * Internal: the plan's header row, which opens and folds its steps
 */
const PlanToggle = ({
  children,
  isExpanded,
  onPress,
  controls,
}: PlanToggleProps): React.ReactElement => (
  <Pressable
    onPress={onPress}
    style={fullWidth}
    {...makeAccessible({ role: 'button', expanded: isExpanded, controls })}
  >
    {children}
  </Pressable>
);

export { PlanToggle };
