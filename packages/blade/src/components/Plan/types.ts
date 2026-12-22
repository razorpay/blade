import type React from 'react';
import type { QueueItemProps } from '~components/Queue';
import type { StyledPropsBlade } from '~components/Box/styledProps';
import type { DataAnalyticsAttribute, TestID } from '~utils/types';

type PlanProps = {
  /**
   * What the plan is for, such as "Plan: refund today's failed payments"
   */
  title: string;
  /**
   * The plan's steps, as `QueueItem`s. The header counts how many are completed.
   */
  children: React.ReactElement<QueueItemProps> | React.ReactElement<QueueItemProps>[];
  /**
   * Whether the agent is still working through the plan. The header shows a blue star and a blue
   * title while it is, and a blue dot once it is done. If a step is `interrupted` when it stops,
   * the header shows a grey ring instead, so a plan that was cut off doesn't look finished.
   *
   * @default false
   */
  isStreaming?: boolean;
  /**
   * Whether the steps are open. Pass it with `onExpandChange` to control the plan.
   */
  isExpanded?: boolean;
  /**
   * Whether the steps start open when uncontrolled
   *
   * @default true
   */
  defaultIsExpanded?: boolean;
  /**
   * Called when the header is pressed to open or fold the steps
   */
  onExpandChange?: ({ isExpanded }: { isExpanded: boolean }) => void;
} & TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;

/**
 * Internal: what the header shows, worked out from `isStreaming` and the steps
 */
type PlanStatus = 'running' | 'interrupted' | 'done';

type PlanToggleProps = {
  children: React.ReactNode;
  isExpanded: boolean;
  onPress: () => void;
  controls: string;
};

export type { PlanProps, PlanStatus, PlanToggleProps };
