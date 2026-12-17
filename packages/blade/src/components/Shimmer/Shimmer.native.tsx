import React from 'react';
import { ShimmerContext } from './ShimmerContext';
import { useShimmerContextValue } from './useShimmerContextValue';
import type { ShimmerProps } from './types';

/**
 * ## Shimmer
 *
 * On React Native, text cannot clip a gradient to its letters, so every Blade text inside pulses
 * (dims and recovers once per sweep) with the same timing as the web band.
 * There is no scroll detection on native, so `in-view` plays like `mount`.
 */
const Shimmer = ({ children, ...settings }: ShimmerProps): React.ReactElement => {
  const value = useShimmerContextValue(settings, { hasStarted: true });
  return <ShimmerContext.Provider value={value}>{children}</ShimmerContext.Provider>;
};

export { Shimmer };
