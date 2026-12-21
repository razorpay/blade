import type { DataAnalyticsAttribute, TestID } from '~utils/types';

type QueueItemStatus = 'pending' | 'running' | 'completed';

type QueueItemProps = {
  /**
   * What the step is, such as "Create refunds"
   */
  title: string;
  /**
   * - `pending`: not started (dashed ring)
   * - `running`: in progress (turning arc, blue text)
   * - `completed`: done (grey check, greyed-out text)
   *
   * @default 'pending'
   */
  status?: QueueItemStatus;
} & TestID &
  DataAnalyticsAttribute;

export type { QueueItemProps, QueueItemStatus };
