import React from 'react';

type TraceItemPosition = {
  isFirst: boolean;
  isLast: boolean;
  /**
   * Whether the list the step sits in is open, so a running marker can stop turning while folded
   */
  isListExpanded: boolean;
};

/**
 * Set by `Trace` for each step, so a step knows where it sits in the list: steps after the first
 * draw a divider and the line from the step above, and steps before the last draw the line to the
 * step below. A `TraceItem` used on its own has no position and draws neither.
 */
const TraceItemPositionContext = React.createContext<TraceItemPosition | null>(null);

const useTraceItemPosition = (): TraceItemPosition | null =>
  React.useContext(TraceItemPositionContext);

export { TraceItemPositionContext, useTraceItemPosition };
export type { TraceItemPosition };
