import type { QueueItemStatus } from './types';
import type { BaseTextProps } from '~components/Typography/BaseText/types';

/**
 * The checklist marker is a 12px circle drawn with a 1.5px line, heavier than a trace step's
 * marker so a plan reads as a checklist rather than a log.
 */
const checklistMarkerGeometry = {
  boxSize: 12,
  center: 6,
  ringRadius: 5.25,
  ringStrokeWidth: 1.5,
  // the running arc covers a third of the ring, starting at 12 o'clock
  runningArcDegrees: 120,
  pendingDashCount: 10,
  // share of each dash slot that is drawn (the rest is the gap)
  pendingDashRatio: 0.5,
} as const;

const queueItemTitleColor: Record<QueueItemStatus, BaseTextProps['color']> = {
  pending: 'surface.text.gray.muted',
  running: 'interactive.text.primary.normal',
  completed: 'surface.text.gray.disabled',
};

/**
 * Read by screen readers before each step's title, as the marker is decorative
 */
const queueItemStatusLabel: Record<QueueItemStatus, string> = {
  pending: 'To do',
  running: 'In progress',
  completed: 'Done',
};

export { checklistMarkerGeometry, queueItemTitleColor, queueItemStatusLabel };
