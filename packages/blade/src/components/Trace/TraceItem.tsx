import React from 'react';
import { TraceMarker } from './TraceMarker';
import { TraceDisclosure } from './TraceDisclosure';
import { useTraceItemPosition } from './TraceContext';
import {
  getTraceItemOffsets,
  traceItemStatusLabel,
  traceItemStatusToMarker,
  traceItemTitleColor,
} from './traceTokens';
import type { TraceItemProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { Badge } from '~components/Badge';
import { Divider } from '~components/Divider';
import { Text } from '~components/Typography';
import { VisuallyHidden } from '~components/VisuallyHidden';
import { useTheme } from '~components/BladeProvider';
import { makeSize } from '~utils/makeSize';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';

type TraceItemRowProps = Pick<TraceItemProps, 'title' | 'target' | 'description'> &
  Required<Pick<TraceItemProps, 'type' | 'status'>> & {
    chevron?: React.ReactNode;
    isMarkerPaused: boolean;
  };

const TraceItemRow = ({
  title,
  target,
  description,
  type,
  status,
  chevron,
  isMarkerPaused,
}: TraceItemRowProps): React.ReactElement => {
  const { theme } = useTheme();
  const isThought = type === 'thought';
  const statusLabel = isThought ? null : traceItemStatusLabel[status];

  return (
    <BaseBox
      display="flex"
      flexDirection="row"
      alignItems="center"
      gap="spacing.3"
      paddingY="spacing.3"
      paddingX="spacing.4"
    >
      {/* the marker sits in a box one text line tall, so it centres on the first line */}
      <BaseBox
        height={makeSize(theme.typography.lineHeights[75])}
        display="flex"
        alignItems="center"
        alignSelf="flex-start"
      >
        <TraceMarker
          status={isThought ? 'thought' : traceItemStatusToMarker[status]}
          isPaused={isMarkerPaused}
        />
      </BaseBox>
      <BaseBox
        display="flex"
        flexDirection="row"
        alignItems="center"
        gap="spacing.3"
        flex={1}
        minWidth="0px"
      >
        {/* out of the layout, so it adds no gap to the row */}
        {statusLabel ? (
          <VisuallyHidden>
            <Text>{`${statusLabel}: `}</Text>
          </VisuallyHidden>
        ) : null}
        <Text
          size="small"
          color={isThought ? 'surface.text.gray.muted' : traceItemTitleColor[status]}
        >
          {title}
        </Text>
        {target && !isThought ? (
          <BaseBox flex={1} minWidth="0px">
            <Text
              size="small"
              weight="medium"
              color="surface.text.gray.normal"
              truncateAfterLines={1}
            >
              {target}
            </Text>
          </BaseBox>
        ) : null}
      </BaseBox>
      {description ? (
        <Text size="small" color="surface.text.gray.muted">
          {description}
        </Text>
      ) : null}
      {status === 'approval' && !isThought ? (
        <Badge color="notice" size="small" emphasis="subtle">
          Needs approval
        </Badge>
      ) : null}
      {chevron}
    </BaseBox>
  );
};

/**
 * The line and divider that join a step to the ones above and below it inside a `Trace`.
 */
const TraceItemConnectors = ({
  isFirst,
  isLast,
}: {
  isFirst: boolean;
  isLast: boolean;
}): React.ReactElement => {
  const { theme } = useTheme();
  const { textInset, lineOffset } = getTraceItemOffsets(theme.spacing);
  // the line below starts under the marker: the row's top padding plus one text line
  const lineBelowTop = theme.spacing[3] + theme.typography.lineHeights[75];

  return (
    <>
      {isFirst ? null : (
        <>
          <BaseBox position="absolute" top="spacing.0" left={makeSize(textInset)} right="spacing.0">
            <Divider variant="muted" />
          </BaseBox>
          <BaseBox
            position="absolute"
            top="spacing.0"
            left={makeSize(lineOffset)}
            height={makeSize(theme.spacing[3])}
            display="flex"
          >
            <Divider orientation="vertical" variant="subtle" />
          </BaseBox>
        </>
      )}
      {isLast ? null : (
        <BaseBox
          position="absolute"
          top={makeSize(lineBelowTop)}
          bottom="spacing.0"
          left={makeSize(lineOffset)}
          display="flex"
        >
          <Divider orientation="vertical" variant="subtle" />
        </BaseBox>
      )}
    </>
  );
};

const _TraceItem = ({
  title,
  target,
  description,
  type = 'action',
  status = 'completed',
  children,
  isExpanded,
  defaultIsExpanded,
  onExpandChange,
  testID,
  ...rest
}: TraceItemProps): React.ReactElement => {
  const { theme } = useTheme();
  const position = useTraceItemPosition();
  const rowProps = {
    title,
    target,
    description,
    type,
    status,
    isMarkerPaused: position ? !position.isListExpanded : false,
  };
  // toArray drops null, undefined and booleans, so `{isDone && <Output />}` adds no empty details
  const hasDetails = React.Children.toArray(children).length > 0;

  return (
    <BaseBox
      position="relative"
      width="100%"
      {...metaAttribute({ name: MetaConstants.TraceItem, testID })}
      {...getStyledProps(rest)}
      {...makeAnalyticsAttribute(rest)}
    >
      {position ? <TraceItemConnectors {...position} /> : null}
      {hasDetails ? (
        <TraceDisclosure
          isExpanded={isExpanded}
          defaultIsExpanded={defaultIsExpanded}
          onExpandChange={onExpandChange}
          hasInsetFocusRing
          renderHeader={(chevron) => <TraceItemRow {...rowProps} chevron={chevron} />}
        >
          <BaseBox
            display="flex"
            flexDirection="column"
            gap="spacing.3"
            paddingRight="spacing.4"
            paddingBottom="spacing.4"
            paddingLeft={makeSize(getTraceItemOffsets(theme.spacing).textInset)}
          >
            {children}
          </BaseBox>
        </TraceDisclosure>
      ) : (
        <TraceItemRow {...rowProps} />
      )}
    </BaseBox>
  );
};

/**
 * One step in a log of agent work: a status marker, what the agent did and what it acted on.
 * Steps with `children` open to show details such as output or an error. Use it on its own, or as
 * a step inside `Trace`.
 *
 * @example
 * ```tsx
 * <TraceItem status="completed" title="Searched payments" target="order 4512" description="0.4s" />
 * ```
 */
const TraceItem = assignWithoutSideEffects(_TraceItem, {
  componentId: MetaConstants.TraceItem,
});

export { TraceItem };
