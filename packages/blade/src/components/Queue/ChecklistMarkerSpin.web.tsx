import React from 'react';
import styled, { css, keyframes } from 'styled-components';
import { motion as spinnerMotion } from '~components/Spinner/BaseSpinner/spinnerTokens';
import getIn from '~utils/lodashButBetter/get';
import { makeMotionTime } from '~utils/makeMotionTime';

const spin = keyframes`
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
`;

const StyledChecklistMarkerSpin = styled.span<{ $isPaused: boolean }>(
  ({ theme, $isPaused }) => css`
    display: flex;
    animation: ${spin} ${makeMotionTime(getIn(theme.motion, spinnerMotion.duration))} linear
      infinite;
    animation-play-state: ${$isPaused ? 'paused' : 'running'};

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  `,
);

/**
 * Turns the running marker at the same pace as Blade's Spinner. It holds still with reduced motion.
 */
const ChecklistMarkerSpin = ({
  children,
  isPaused,
}: {
  children: React.ReactNode;
  isPaused: boolean;
}): React.ReactElement => (
  <StyledChecklistMarkerSpin $isPaused={isPaused}>{children}</StyledChecklistMarkerSpin>
);

export { ChecklistMarkerSpin };
