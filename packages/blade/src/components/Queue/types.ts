import type { DataAnalyticsAttribute, TestID } from '~utils/types';

type QueueItemStatus = 'pending' | 'running' | 'interrupted' | 'completed';

type QueueItemProps = {
  /**
   * What the step is, such as "Create refunds"
   */
  title: string;
  /**
   * - `pending`: not started (dashed ring)
   * - `running`: in progress (turning arc, blue text)
   * - `interrupted`: where the agent was cut off, such as by a new message (circle with three dots)
   * - `completed`: done (grey check, greyed-out text)
   *
   * @default 'pending'
   */
  status?: QueueItemStatus;
} & TestID &
  DataAnalyticsAttribute;

export type { QueueItemProps, QueueItemStatus };
