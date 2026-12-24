import type React from 'react';
import type { StyledPropsBlade } from '~components/Box/styledProps';
import type { DataAnalyticsAttribute, TestID } from '~utils/types';

/**
 * Internal: the status shapes drawn at the start of a step.
 */
type TraceMarkerStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'waiting'
  | 'error'
  | 'interrupted'
  | 'thought';

type TraceExpandProps = {
  /**
   * Opens the details. Use with `onExpandChange` to control it.
   */
  isExpanded?: boolean;
  /**
   * Whether the details start open when uncontrolled.
   *
   * @default false
   */
  defaultIsExpanded?: boolean;
  /**
   * Called when someone opens or closes the details.
   */
  onExpandChange?: ({ isExpanded }: { isExpanded: boolean }) => void;
};

type TraceItemProps = {
  /**
   * What the agent did, as a short verb phrase in the right tense, such as "Searched payments"
   * or "Searching payments". For `type="thought"`, the whole line of narration.
   */
  title: string;
  /**
   * What the step acted on, such as "order 4512". Cut to one line when it is long.
   */
  target?: string;
  /**
   * Short trailing detail, such as how long the step took ("0.4s").
   */
  description?: string;
  /**
   * `action` is a step the agent took. `thought` is grey narration of its reasoning, with a grey
   * dot and no target.
   *
   * @default 'action'
   */
  type?: 'action' | 'thought';
  /**
   * State of the step, shown by the marker and the title colour. Screen readers hear it before the
   * title, except for `completed` (the title says it) and `approval` (the badge does):
   * - `pending`: not started yet (dashed ring)
   * - `running`: in progress (spinning blue arc, blue title)
   * - `completed`: finished (blue dot)
   * - `error`: failed (red dot, red title)
   * - `approval`: waiting for someone to approve it (orange dot and a "Needs approval" badge)
   * - `interrupted`: stopped before it finished (grey ring)
   *
   * @default 'completed'
   */
  status?: 'pending' | 'running' | 'completed' | 'error' | 'approval' | 'interrupted';
  /**
   * Details shown when the step is opened, such as its output or an error. When set, the row gets
   * a chevron and can be opened.
   */
  children?: React.ReactNode;
} & TraceExpandProps &
  TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;

type TraceProps = {
  /**
   * Summary of the steps, such as "Explored 3 steps". Always shown; it opens and closes the list.
   */
  title: string;
  /**
   * Short detail after the title, such as how long the steps took ("0:12").
   */
  description?: string;
  /**
   * The steps, as `TraceItem`s.
   */
  children: React.ReactElement<TraceItemProps> | React.ReactElement<TraceItemProps>[];
} & TraceExpandProps &
  TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;

type TraceToggleProps = {
  children: React.ReactNode;
  isExpanded: boolean;
  onPress: () => void;
  /**
   * id of the element the toggle shows and hides
   */
  controls?: string;
  /**
   * Draws the web focus ring inside the row, for rows that have padding around their content
   */
  hasInsetFocusRing?: boolean;
};

export type { TraceMarkerStatus, TraceExpandProps, TraceItemProps, TraceProps, TraceToggleProps };
