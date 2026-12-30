import React from 'react';
import styled from 'styled-components';
import { getTransitionDuration, getTransitionEasing } from '~components/Collapsible/commonStyles';
import { ChevronRightIcon } from '~components/Icons';
import { castWebType } from '~utils';
import { makeAccessible } from '~utils/makeAccessible';

const StyledTraceChevron = styled.span<{ $isExpanded: boolean }>(({ theme, $isExpanded }) => ({
  display: 'flex',
  transform: `rotate(${$isExpanded ? 90 : 0}deg)`,
  transitionProperty: 'transform',
  // the same timing as the content opening below it, so the two move together
  transitionDuration: castWebType(getTransitionDuration(theme)),
  transitionTimingFunction: castWebType(getTransitionEasing(theme)),
  '@media (prefers-reduced-motion: reduce)': {
    transition: 'none',
  },
}));

/**
 * Internal: points right when closed and turns to point down when open.
 */
const TraceChevron = ({ isExpanded }: { isExpanded: boolean }): React.ReactElement => (
  <StyledTraceChevron $isExpanded={isExpanded} {...makeAccessible({ hidden: true })}>
    <ChevronRightIcon size="medium" color="surface.icon.gray.muted" />
  </StyledTraceChevron>
);

export { TraceChevron };
