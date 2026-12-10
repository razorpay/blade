import React from 'react';
import type { ShimmerContextValue } from './types';

/**
 * Carries the shimmer settings down to BaseText, which paints the effect itself.
 * A wrapper cannot do it: every Blade text sets its own colour, which would cover a gradient set from outside.
 */
const ShimmerContext = React.createContext<ShimmerContextValue | null>(null);

const useShimmerContext = (): ShimmerContextValue | null => React.useContext(ShimmerContext);

/**
 * CSS variables each painted text reads. They place one shared band across the whole group:
 * - size: the band image, three times the group width (the band sits in its middle)
 * - from / to: where that image starts and ends, shifted by how far this piece sits from the group's left edge
 * BaseText falls back to percentages when they are missing, which gives the same result for a single piece.
 */
const SHIMMER_VARS = {
  size: '--blade-shimmer-size',
  from: '--blade-shimmer-from',
  to: '--blade-shimmer-to',
} as const;

/**
 * How strong the shimmer is, as a share of the text's own colour at the brightest point of the band (web)
 * or the dimmest point of the pulse (native). One value keeps both platforms equally noticeable.
 */
const SHIMMER_STRENGTH = 0.35;

export { ShimmerContext, useShimmerContext, SHIMMER_VARS, SHIMMER_STRENGTH };
