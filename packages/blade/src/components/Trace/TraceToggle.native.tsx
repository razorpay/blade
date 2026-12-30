import React from 'react';
import { Pressable } from 'react-native';
import type { TraceToggleProps } from './types';
import { makeAccessible } from '~utils/makeAccessible';

const fullWidth = { width: '100%' } as const;

/**
 * Internal: the row that opens and closes a trace step or the list of steps.
 */
const TraceToggle = ({
  children,
  isExpanded,
  onPress,
  controls,
}: TraceToggleProps): React.ReactElement => (
  <Pressable
    onPress={onPress}
    style={fullWidth}
    {...makeAccessible({ role: 'button', expanded: isExpanded, controls })}
  >
    {children}
  </Pressable>
);

export { TraceToggle };
