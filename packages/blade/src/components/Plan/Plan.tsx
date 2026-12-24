import React from 'react';
import { PlanToggle } from './PlanToggle';
import { PlanChevron } from './PlanChevron';
import { PlanStatusIcon } from './PlanStatusIcon';
import type { PlanProps, PlanStatus } from './types';
import type { QueueItemProps } from '~components/Queue';
import { QueueItemListContext } from '~components/Queue/QueueItemListContext';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { Collapsible } from '~components/Collapsible/Collapsible';
import { CollapsibleBody } from '~components/Collapsible/CollapsibleBody';
import { useCollapsible } from '~components/Collapsible/CollapsibleContext';
import { Text } from '~components/Typography';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { makeAccessible } from '~utils/makeAccessible';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';

const PlanHeader = ({
  title,
  status,
  doneCount,
  stepCount,
}: {
  title: string;
  status: PlanStatus;
  doneCount: number;
  stepCount: number;
}): React.ReactElement => {
  const { isExpanded, onExpandChange, collapsibleBodyId } = useCollapsible();

  return (
    <PlanToggle
      isExpanded={isExpanded}
      onPress={() => onExpandChange(!isExpanded)}
      controls={collapsibleBodyId}
    >
      <BaseBox display="flex" flexDirection="row" alignItems="center" gap="spacing.3">
        {/* a long title wraps rather than pushing the count and chevron off the row */}
        <BaseBox
          display="flex"
          flexDirection="row"
          alignItems="center"
          gap="spacing.2"
          flexShrink={1}
          minWidth="0px"
        >
          <PlanStatusIcon status={status} />
          <Text
            size="small"
            color={
              status === 'running' ? 'interactive.text.primary.normal' : 'surface.text.gray.muted'
            }
          >
            {title}
          </Text>
        </BaseBox>
        <BaseBox flexShrink={0}>
          <Text variant="caption" size="small" color="surface.text.gray.muted">
            · {doneCount} of {stepCount} done
          </Text>
        </BaseBox>
        {/* takes the free space, so the chevron sits at the end of the row */}
        <BaseBox flex={1} />
        <PlanChevron isExpanded={isExpanded} />
      </BaseBox>
    </PlanToggle>
  );
};

const PlanSteps = ({ children }: { children: React.ReactNode }): React.ReactElement => {
  const { isExpanded } = useCollapsible();

  return (
    <BaseBox paddingTop="spacing.3">
      <BaseBox
        display="flex"
        flexDirection="column"
        paddingY="spacing.2"
        backgroundColor="surface.background.gray.intense"
        borderWidth="thin"
        borderColor="surface.border.gray.muted"
        borderRadius="medium"
        {...makeAccessible({ role: 'list' })}
      >
        <QueueItemListContext.Provider value={{ isListExpanded: isExpanded }}>
          {children}
        </QueueItemListContext.Provider>
      </BaseBox>
    </BaseBox>
  );
};

const _Plan = ({
  title,
  children,
  isStreaming = false,
  isExpanded,
  defaultIsExpanded = true,
  onExpandChange,
  testID,
  ...rest
}: PlanProps): React.ReactElement => {
  const steps = React.Children.toArray(
    children,
  ).filter((child): child is React.ReactElement<QueueItemProps> => React.isValidElement(child));
  const doneCount = steps.filter((step) => step.props.status === 'completed').length;
  const getStatus = (): PlanStatus => {
    if (isStreaming) return 'running';
    return steps.some((step) => step.props.status === 'interrupted') ? 'interrupted' : 'done';
  };

  return (
    <BaseBox
      width="100%"
      {...metaAttribute({ name: MetaConstants.Plan, testID })}
      {...getStyledProps(rest)}
      {...makeAnalyticsAttribute(rest)}
    >
      <Collapsible
        isExpanded={isExpanded}
        // when controlled, isExpanded alone decides, so a stray defaultIsExpanded can't open the steps
        defaultIsExpanded={isExpanded === undefined ? defaultIsExpanded : undefined}
        onExpandChange={onExpandChange}
        _shouldApplyWidthRestrictions={false}
        // the trigger is the plan's own header rather than CollapsibleButton or CollapsibleLink
        _dangerouslyDisableValidations
      >
        <PlanHeader
          title={title}
          status={getStatus()}
          doneCount={doneCount}
          stepCount={steps.length}
        />
        <CollapsibleBody _hasMargin={false} width="100%">
          <PlanSteps>{steps}</PlanSteps>
        </CollapsibleBody>
      </Collapsible>
    </BaseBox>
  );
};

/**
 * The steps an AI agent intends to take, and how far it has got. The header counts completed
 * steps ("2 of 4 done") and folds the checklist of `QueueItem`s below it.
 *
 * A plan starts running as soon as it appears, so it has no start or pause button; the chat
 * input's stop button, or a new message, interrupts it. Turn `isStreaming` off then and mark the
 * step it was on `interrupted`.
 *
 * @example
 * ```tsx
 * <Plan title="Plan: refund today's failed payments" isStreaming>
 *   <QueueItem status="completed" title="Find failed payments from today" />
 *   <QueueItem status="completed" title="Check refund eligibility" />
 *   <QueueItem status="running" title="Create refunds" />
 *   <QueueItem title="Email customers" />
 * </Plan>
 * ```
 */
const Plan = assignWithoutSideEffects(_Plan, {
  componentId: MetaConstants.Plan,
});

export { Plan };
