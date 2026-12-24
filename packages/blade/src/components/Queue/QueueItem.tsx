import React from 'react';
import { ChecklistMarker } from './ChecklistMarker';
import { QueueItemListContext } from './QueueItemListContext';
import { queueItemStatusLabel, queueItemTitleColor } from './queueTokens';
import type { QueueItemProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { Text } from '~components/Typography';
import { VisuallyHidden } from '~components/VisuallyHidden';
import { isReactNative } from '~utils';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { makeAccessible } from '~utils/makeAccessible';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { makeSize } from '~utils/makeSize';
import { useTheme } from '~components/BladeProvider';

const _QueueItem = ({
  title,
  status = 'pending',
  testID,
  ...rest
}: QueueItemProps): React.ReactElement => {
  const { theme } = useTheme();
  const { isListExpanded } = React.useContext(QueueItemListContext);

  return (
    <BaseBox
      display="flex"
      flexDirection="row"
      alignItems="flex-start"
      gap="spacing.3"
      paddingX="spacing.4"
      paddingY="spacing.2"
      // React Native has no listitem role
      {...makeAccessible(isReactNative() ? {} : { role: 'listitem' })}
      {...metaAttribute({ name: MetaConstants.QueueItem, testID })}
      {...makeAnalyticsAttribute(rest)}
    >
      {/* as tall as the first line of text, so the marker sits on it when the title wraps */}
      <BaseBox
        height={makeSize(theme.typography.lineHeights[75])}
        display="flex"
        alignItems="center"
      >
        <ChecklistMarker status={status} isPaused={!isListExpanded} />
      </BaseBox>
      <BaseBox flex={1} minWidth="0px">
        {/* the marker is decorative, so screen readers hear the status in words first */}
        <VisuallyHidden>
          <Text>{`${queueItemStatusLabel[status]}: `}</Text>
        </VisuallyHidden>
        <Text size="small" color={queueItemTitleColor[status]}>
          {title}
        </Text>
      </BaseBox>
    </BaseBox>
  );
};

/**
 * One step in a checklist, such as a step of a `Plan`: a dashed ring to do, a turning arc in
 * progress, a circle with three dots where the agent was cut off, and a grey check when done.
 *
 * @example
 * ```tsx
 * <Plan title="Plan: refund today's failed payments" isStreaming>
 *   <QueueItem status="completed" title="Find failed payments from today" />
 *   <QueueItem status="running" title="Create refunds" />
 *   <QueueItem title="Email customers" />
 * </Plan>
 * ```
 */
const QueueItem = assignWithoutSideEffects(_QueueItem, {
  componentId: MetaConstants.QueueItem,
});

export { QueueItem };
