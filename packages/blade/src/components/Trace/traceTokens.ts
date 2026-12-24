import type { TraceItemProps, TraceMarkerStatus } from './types';
import type { BaseTextProps } from '~components/Typography/BaseText/types';
import type { Theme } from '~components/BladeProvider';

/**
 * The marker is drawn on a 12px box: dots are 6px across and rings are 8px across with a 1px line,
 * so every status carries the same visual weight.
 */
const traceMarkerGeometry = {
  boxSize: 12,
  center: 6,
  dotRadius: 3,
  ringRadius: 3.5,
  ringStrokeWidth: 1,
  // the running arc covers a third of the ring, starting at 12 o'clock
  runningArcDegrees: 120,
  pendingDashCount: 8,
  // share of each dash slot that is drawn (the rest is the gap)
  pendingDashRatio: 0.58,
} as const;

/**
 * Horizontal positions inside a step row, from its left edge, following the row's padding
 * (spacing.4), the marker and the gap after it (spacing.3).
 *
 * - `textInset`: where the text starts. Dividers between steps and the details start here, so they
 *   never cross the line joining the markers.
 * - `lineOffset`: where the joining line's left edge sits, so its centre lines up with the
 *   marker's centre (hence half the line's width taken off).
 */
const getTraceItemOffsets = (
  spacing: Theme['spacing'],
): { textInset: number; lineOffset: number } => ({
  textInset: spacing[4] + traceMarkerGeometry.boxSize + spacing[3],
  lineOffset: spacing[4] + traceMarkerGeometry.center - traceMarkerGeometry.ringStrokeWidth / 2,
});

/**
 * The marker keeps the status names of the `_Trace Marker` component in Figma, which the step's
 * public `status` maps onto.
 */
const traceItemStatusToMarker: Record<NonNullable<TraceItemProps['status']>, TraceMarkerStatus> = {
  pending: 'pending',
  running: 'running',
  completed: 'completed',
  error: 'error',
  approval: 'waiting',
  interrupted: 'interrupted',
};

const traceItemTitleColor: Record<NonNullable<TraceItemProps['status']>, BaseTextProps['color']> = {
  pending: 'surface.text.gray.muted',
  running: 'interactive.text.primary.normal',
  completed: 'surface.text.gray.muted',
  error: 'feedback.text.negative.intense',
  approval: 'surface.text.gray.muted',
  interrupted: 'surface.text.gray.muted',
};

/**
 * Read by screen readers before the step's title, as the marker is decorative. Null where the row
 * already says it: a completed step's title is in the past tense, and approval has a badge.
 */
const traceItemStatusLabel: Record<NonNullable<TraceItemProps['status']>, string | null> = {
  pending: 'Not started',
  running: 'In progress',
  completed: null,
  error: 'Failed',
  approval: null,
  interrupted: 'Interrupted',
};

export {
  traceMarkerGeometry,
  getTraceItemOffsets,
  traceItemStatusToMarker,
  traceItemTitleColor,
  traceItemStatusLabel,
};
