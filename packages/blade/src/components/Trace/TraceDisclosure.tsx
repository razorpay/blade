import React from 'react';
import { TraceToggle } from './TraceToggle';
import { TraceChevron } from './TraceChevron';
import type { TraceExpandProps } from './types';
import { Collapsible } from '~components/Collapsible/Collapsible';
import { CollapsibleBody } from '~components/Collapsible/CollapsibleBody';
import { useCollapsible } from '~components/Collapsible/CollapsibleContext';

type TraceDisclosureProps = TraceExpandProps & {
  /**
   * Renders the always-visible row. It gets the chevron to place in the row.
   */
  renderHeader: (chevron: React.ReactElement) => React.ReactNode;
  children: React.ReactNode;
  hasInsetFocusRing?: boolean;
};

const TraceDisclosureHeader = ({
  renderHeader,
  hasInsetFocusRing,
}: Pick<TraceDisclosureProps, 'renderHeader' | 'hasInsetFocusRing'>): React.ReactElement => {
  const { isExpanded, onExpandChange, collapsibleBodyId } = useCollapsible();

  return (
    <TraceToggle
      isExpanded={isExpanded}
      onPress={() => onExpandChange(!isExpanded)}
      controls={collapsibleBodyId}
      hasInsetFocusRing={hasInsetFocusRing}
    >
      {renderHeader(<TraceChevron isExpanded={isExpanded} />)}
    </TraceToggle>
  );
};

/**
 * Internal: a row that opens and closes the content below it, shared by `Trace` and `TraceItem`.
 * `Collapsible` gives the open and close motion on web and native, and the id the row points to.
 */
const TraceDisclosure = ({
  renderHeader,
  children,
  hasInsetFocusRing,
  isExpanded,
  defaultIsExpanded = false,
  onExpandChange,
}: TraceDisclosureProps): React.ReactElement => (
  <Collapsible
    isExpanded={isExpanded}
    // when controlled, isExpanded alone decides, so a stray defaultIsExpanded can't open the body
    defaultIsExpanded={isExpanded === undefined ? defaultIsExpanded : undefined}
    onExpandChange={onExpandChange}
    _shouldApplyWidthRestrictions={false}
    // the trigger is our own row rather than CollapsibleButton or CollapsibleLink
    _dangerouslyDisableValidations
  >
    <TraceDisclosureHeader renderHeader={renderHeader} hasInsetFocusRing={hasInsetFocusRing} />
    <CollapsibleBody _hasMargin={false} width="100%">
      {children}
    </CollapsibleBody>
  </Collapsible>
);

export { TraceDisclosure };
