import React from 'react';
import styled from 'styled-components';
import type { TraceToggleProps } from './types';
import { getFocusRingStyles } from '~utils/getFocusRingStyles';
import { makeAccessible } from '~utils/makeAccessible';

const StyledTraceToggle = styled.button<{ $hasInsetFocusRing?: boolean }>(
  ({ theme, $hasInsetFocusRing }) => ({
    display: 'block',
    width: '100%',
    margin: 0,
    padding: 0,
    border: 'none',
    background: 'none',
    color: 'inherit',
    font: 'inherit',
    textAlign: 'left',
    cursor: 'pointer',
    borderRadius: theme.border.radius.small,
    '&:focus-visible': {
      ...getFocusRingStyles({ theme, negativeOffset: $hasInsetFocusRing }),
    },
  }),
);

/**
 * Internal: the row that opens and closes a trace step or the list of steps.
 */
const TraceToggle = ({
  children,
  isExpanded,
  onPress,
  controls,
  hasInsetFocusRing,
}: TraceToggleProps): React.ReactElement => (
  <StyledTraceToggle
    type="button"
    onClick={onPress}
    $hasInsetFocusRing={hasInsetFocusRing}
    {...makeAccessible({ expanded: isExpanded, controls })}
  >
    {children}
  </StyledTraceToggle>
);

export { TraceToggle };
