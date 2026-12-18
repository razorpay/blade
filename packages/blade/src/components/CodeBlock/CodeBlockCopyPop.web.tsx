import React from 'react';
import styled, { css, keyframes } from 'styled-components';
import { castWebType } from '~utils';
import { makeMotionTime } from '~utils/makeMotionTime';

const pop = keyframes`
  from {
    transform: scale(0.5);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
`;

const StyledCodeBlockCopyPop = styled.span<{ $shouldAnimate: boolean }>(
  ({ theme, $shouldAnimate }) => css`
    display: inline-flex;
    ${$shouldAnimate &&
    css`
      /* the overshoot easing grows the icon a little past full size before it settles */
      animation: ${pop} ${makeMotionTime(theme.motion.duration.quick)}
        ${castWebType(theme.motion.easing.overshoot)};
    `}

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  `,
);

/**
 * Pops the copy button's icon in when it changes between copy and the check mark. The first
 * render doesn't animate, so the block appears without a flourish.
 */
const CodeBlockCopyPop = ({
  isCopied,
  children,
}: {
  isCopied: boolean;
  children: React.ReactNode;
}): React.ReactElement => {
  // Remembers whether the icon has changed since mount. Kept in state, not refs, so a render
  // React throws away can't leave a wrong value behind.
  const [previous, setPrevious] = React.useState(isCopied);
  const [hasChanged, setHasChanged] = React.useState(false);
  if (previous !== isCopied) {
    setPrevious(isCopied);
    setHasChanged(true);
  }

  // a new key restarts the animation each time the icon changes
  return (
    <StyledCodeBlockCopyPop key={String(isCopied)} $shouldAnimate={hasChanged}>
      {children}
    </StyledCodeBlockCopyPop>
  );
};

export { CodeBlockCopyPop };
