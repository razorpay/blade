import React from 'react';
import { SuggestionContext } from './SuggestionContext';
import { SuggestionScroll } from './SuggestionScroll';
import type { SuggestionContextType, SuggestionGroupProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { isReactNative } from '~utils';
import { makeAccessible } from '~utils/makeAccessible';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';

const _SuggestionGroup = ({
  children,
  layout = 'scroll',
  onSuggestionClick,
  isDisabled,
  accessibilityLabel = 'Suggested prompts',
  testID,
  ...rest
}: SuggestionGroupProps): React.ReactElement => {
  const isStack = layout === 'stack';
  let count = 0;
  const suggestions = React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) return child;
    count += 1;
    const context: SuggestionContextType = {
      variant: isStack ? 'row' : 'chip',
      number: isStack ? count : undefined,
      isDisabled,
      onSuggestionClick,
    };
    return <SuggestionContext.Provider value={context}>{child}</SuggestionContext.Provider>;
  });

  return (
    <BaseBox
      {...makeAccessible({ role: 'group', label: accessibilityLabel })}
      // on React Native an accessible container hides the buttons inside it from screen readers
      {...(isReactNative() ? { accessible: false } : {})}
      {...metaAttribute({ name: MetaConstants.SuggestionGroup, testID })}
      {...getStyledProps(rest)}
      {...makeAnalyticsAttribute(rest)}
    >
      {layout === 'scroll' ? (
        <SuggestionScroll>{suggestions}</SuggestionScroll>
      ) : (
        <BaseBox
          display="flex"
          flexDirection={isStack ? 'column' : 'row'}
          flexWrap={isStack ? undefined : 'wrap'}
          gap={isStack ? 'spacing.2' : 'spacing.3'}
        >
          {suggestions}
        </BaseBox>
      )}
    </BaseBox>
  );
};

/**
 * A set of `Suggestion`s: ready-made prompts the user can send with one press. Shows them as a
 * line of chips that scrolls sideways (`scroll`), chips that wrap (`wrap`), or numbered rows
 * (`stack`), such as in ChatMessage's `footerActions`.
 *
 * @example
 * ```tsx
 * <SuggestionGroup layout="wrap" onSuggestionClick={({ value }) => sendMessage(value)}>
 *   <Suggestion>Show today's failed payments</Suggestion>
 *   <Suggestion>Why was my payout delayed?</Suggestion>
 * </SuggestionGroup>
 * ```
 */
const SuggestionGroup = assignWithoutSideEffects(_SuggestionGroup, {
  componentId: MetaConstants.SuggestionGroup,
});

export { SuggestionGroup };
