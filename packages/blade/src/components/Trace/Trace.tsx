import React from 'react';
import { TraceDisclosure } from './TraceDisclosure';
import { TraceItemPositionContext } from './TraceContext';
import type { TraceProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { useCollapsible } from '~components/Collapsible/CollapsibleContext';
import { Text } from '~components/Typography';
import { makeSize } from '~utils/makeSize';
import { size } from '~tokens/global';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';

const TraceSteps = ({ steps }: { steps: React.ReactElement[] }): React.ReactElement => {
  const { isExpanded } = useCollapsible();

  return (
    <BaseBox paddingTop="spacing.3">
      <BaseBox
        display="flex"
        flexDirection="column"
        backgroundColor="surface.background.gray.intense"
        borderWidth="thin"
        borderColor="surface.border.gray.muted"
        borderRadius="medium"
      >
        {steps.map((step, index) => (
          <TraceItemPositionContext.Provider
            key={step.key ?? index}
            value={{
              isFirst: index === 0,
              isLast: index === steps.length - 1,
              isListExpanded: isExpanded,
            }}
          >
            {step}
          </TraceItemPositionContext.Provider>
        ))}
      </BaseBox>
    </BaseBox>
  );
};

const _Trace = ({
  title,
  description,
  children,
  isExpanded,
  defaultIsExpanded,
  onExpandChange,
  testID,
  ...rest
}: TraceProps): React.ReactElement => {
  const steps = React.Children.toArray(children).filter(React.isValidElement);

  return (
    <BaseBox
      width="100%"
      {...metaAttribute({ name: MetaConstants.Trace, testID })}
      {...getStyledProps(rest)}
      {...makeAnalyticsAttribute(rest)}
    >
      <TraceDisclosure
        isExpanded={isExpanded}
        defaultIsExpanded={defaultIsExpanded}
        onExpandChange={onExpandChange}
        renderHeader={(chevron) => (
          <BaseBox display="flex" flexDirection="row" alignItems="center" gap="spacing.3">
            <BaseBox display="flex" flexDirection="row" alignItems="center" gap="spacing.2">
              <BaseBox
                width={makeSize(size[6])}
                height={makeSize(size[6])}
                borderRadius="max"
                backgroundColor="interactive.background.primary.default"
              />
              <Text size="small" color="surface.text.gray.muted">
                {title}
              </Text>
            </BaseBox>
            {/* takes the free space, so the chevron sits at the end of the row */}
            <BaseBox flex={1} minWidth="0px">
              {description ? (
                <Text size="small" color="surface.text.gray.muted" truncateAfterLines={1}>
                  · {description}
                </Text>
              ) : null}
            </BaseBox>
            {chevron}
          </BaseBox>
        )}
      >
        <TraceSteps steps={steps} />
      </TraceDisclosure>
    </BaseBox>
  );
};

/**
 * A titled, folded list of agent steps. The title, such as "Explored 3 steps", opens a bordered
 * card of `TraceItem`s joined by a thin line, like a timeline.
 *
 * @example
 * ```tsx
 * <Trace title="Explored 3 steps" description="0:12">
 *   <TraceItem status="completed" title="Searched payments" target="order 4512" />
 *   <TraceItem status="running" title="Checking" target="refund eligibility" />
 *   <TraceItem status="pending" title="Preparing" target="refund for pay_Qx81Lm2" />
 * </Trace>
 * ```
 */
const Trace = assignWithoutSideEffects(_Trace, {
  componentId: MetaConstants.Trace,
});

export { Trace };
