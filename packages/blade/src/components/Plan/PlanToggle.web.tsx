import React from 'react';
import styled from 'styled-components';
import type { PlanToggleProps } from './types';
import { getFocusRingStyles } from '~utils/getFocusRingStyles';
import { makeAccessible } from '~utils/makeAccessible';

const StyledPlanToggle = styled.button(({ theme }) => ({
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
    ...getFocusRingStyles({ theme }),
  },
}));

/**
 * Internal: the plan's header row, which opens and folds its steps
 */
const PlanToggle = ({
  children,
  isExpanded,
  onPress,
  controls,
}: PlanToggleProps): React.ReactElement => (
  <StyledPlanToggle
    type="button"
    onClick={onPress}
    {...makeAccessible({ expanded: isExpanded, controls })}
  >
    {children}
  </StyledPlanToggle>
);

export { PlanToggle };
