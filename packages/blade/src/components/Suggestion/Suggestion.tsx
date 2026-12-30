import React from 'react';
import { SuggestionButton } from './SuggestionButton';
import { SuggestionContext } from './SuggestionContext';
import { suggestionColors } from './suggestionTokens';
import type { SuggestionProps } from './types';
import BaseBox from '~components/Box/BaseBox';
import { Text } from '~components/Typography';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { MetaConstants } from '~utils/metaAttribute';

const _Suggestion = ({
  children,
  value,
  icon: Icon,
  isDisabled,
  onClick,
  testID,
  ...rest
}: SuggestionProps): React.ReactElement => {
  const group = React.useContext(SuggestionContext);
  const { variant, number } = group;
  const _isDisabled = Boolean(group.isDisabled) || Boolean(isDisabled);
  const state = _isDisabled ? 'disabled' : 'default';
  const colors = suggestionColors[variant];
  const isChip = variant === 'chip';
  const label = number === undefined ? children : `${number}. ${children}`;

  const handlePress = (): void => {
    const sentValue = value ?? children;
    onClick?.({ value: sentValue });
    group.onSuggestionClick?.({ value: sentValue });
  };

  return (
    <SuggestionButton
      variant={variant}
      isDisabled={_isDisabled}
      onPress={handlePress}
      testID={testID}
      {...rest}
    >
      {isChip && Icon ? (
        <BaseBox display="flex">
          <Icon size="small" color={colors.icon[state]} />
        </BaseBox>
      ) : null}
      {/* chips keep their label on one line; rows wrap like a sentence */}
      <BaseBox paddingX={isChip ? 'spacing.2' : undefined} flexShrink={1}>
        <Text size="medium" color={colors.text[state]} truncateAfterLines={isChip ? 1 : undefined}>
          {label}
        </Text>
      </BaseBox>
    </SuggestionButton>
  );
};

/**
 * A ready-made prompt sent with one press, such as "Show today's failed payments". Place
 * suggestions in a `SuggestionGroup`, which shows them as chips or as numbered rows.
 *
 * @example
 * ```tsx
 * <SuggestionGroup onSuggestionClick={({ value }) => sendMessage(value)}>
 *   <Suggestion>Show today's failed payments</Suggestion>
 *   <Suggestion>Why was my payout delayed?</Suggestion>
 * </SuggestionGroup>
 * ```
 */
const Suggestion = assignWithoutSideEffects(_Suggestion, {
  componentId: MetaConstants.Suggestion,
});

export { Suggestion };
