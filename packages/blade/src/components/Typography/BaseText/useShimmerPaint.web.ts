import React from 'react';
import { css, keyframes } from 'styled-components';
import type { FlattenSimpleInterpolation } from 'styled-components';
import type { BaseTextProps } from './types';
import type { ShimmerContextValue } from '~components/Shimmer/types';
import { SHIMMER_STRENGTH, SHIMMER_VARS } from '~components/Shimmer/ShimmerContext';
import { useTheme } from '~components/BladeProvider';
import getIn from '~utils/lodashButBetter/get';
import { castWebType } from '~utils';
import { useIsomorphicLayoutEffect } from '~utils/useIsomorphicLayoutEffect';

/**
 * One cycle = sweep, then rest. The band crosses the text in the first half and the second half holds still,
 * so a repeat reads as "sweep, pause, sweep" instead of a constant loop.
 * Both ends sit outside the group, so the jump back to the start is never visible.
 *
 * The positions come from CSS variables that <Shimmer> sets per piece, so every piece in a group
 * shows the same band at the same spot. The percentages are the fallback for a lone piece.
 */
const shimmerSweep = keyframes`
  0% { background-position: var(${SHIMMER_VARS.from}, 100%) 0; }
  50%, 100% { background-position: var(${SHIMMER_VARS.to}, 0%) 0; }
`;

/**
 * Registers the text element with its <Shimmer> group and returns the CSS that paints the shimmer,
 * or `undefined` while it should not play yet.
 */
const useShimmerPaint = (
  shimmer: ShimmerContextValue,
  color: BaseTextProps['color'],
  elementRef: React.RefObject<HTMLElement>,
): FlattenSimpleInterpolation | undefined => {
  const { theme } = useTheme();
  const { registerElement, hasStarted, duration, delay, repeat } = shimmer;

  // Layout effect so the group is measured before the first painted frame
  useIsomorphicLayoutEffect(() => {
    const element = elementRef.current;
    if (!registerElement || !element) return undefined;
    return registerElement(element);
  }, [registerElement, elementRef]);

  // Memoised so styled-components does not rebuild the class on every render of the text
  return React.useMemo(() => {
    if (!hasStarted) return undefined;
    // same default colour as getBaseTextStyles
    const textColor =
      color === 'currentColor'
        ? 'currentColor'
        : getIn(theme.colors, color ?? 'surface.text.gray.normal');
    // The band is the text's own colour faded toward transparent, so every colour works without a new token
    const bandColor = `color-mix(in srgb, ${textColor} ${SHIMMER_STRENGTH * 100}%, transparent)`;
    const sweepMs = theme.motion.duration[duration];
    const cycleMs = sweepMs * 2;
    const delayMs = theme.motion.delay[delay];
    const easing = castWebType(theme.motion.easing.standard);
    const iterations = repeat === 'infinite' ? 'infinite' : String(repeat);

    return css`
      /* Anyone who asked the OS for less motion sees plain text */
      @media (prefers-reduced-motion: no-preference) {
        /*
         * Browsers that can't clip a background to text or don't know color-mix() would drop the gradient
         * but still make the letters see-through, leaving invisible text. They get plain text instead.
         */
        @supports ((-webkit-background-clip: text) or (background-clip: text)) and
          (color: color-mix(in srgb, red 50%, transparent)) {
          background-image: linear-gradient(
            90deg,
            ${textColor} 0%,
            ${textColor} 45%,
            ${bandColor} 50%,
            ${textColor} 55%,
            ${textColor} 100%
          );
          background-size: var(${SHIMMER_VARS.size}, 300%) 100%;
          background-position: var(${SHIMMER_VARS.from}, 100%) 0;
          -webkit-background-clip: text;
          background-clip: text;
          /* Only the letters go see-through. 'color' is untouched, so underlines keep their solid colour */
          -webkit-text-fill-color: transparent;
          animation: ${shimmerSweep} ${cycleMs}ms ${easing} ${delayMs}ms ${iterations} both;
        }
      }
    `;
  }, [hasStarted, color, theme, duration, delay, repeat]);
};

export { useShimmerPaint };
