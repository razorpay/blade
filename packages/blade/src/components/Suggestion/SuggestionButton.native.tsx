import React from 'react';
import { Pressable } from 'react-native';
import { getSuggestionColor, suggestionChipHeight, suggestionColors } from './suggestionTokens';
import type { SuggestionButtonProps } from './types';
import { useTheme } from '~components/BladeProvider';
import { makeAccessible } from '~utils/makeAccessible';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';

/**
 * Internal: the pressable part of a suggestion, styled as a chip or a row. Pressing shows the
 * hover colour, as there is no hover on touch screens.
 */
const SuggestionButton = ({
  variant,
  isDisabled,
  onPress,
  children,
  testID,
  ...rest
}: SuggestionButtonProps): React.ReactElement => {
  const { theme } = useTheme();
  const colors = suggestionColors[variant];
  const state = isDisabled ? 'disabled' : 'default';
  const isChip = variant === 'chip';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: isChip ? 'flex-start' : 'stretch',
        height: isChip ? suggestionChipHeight : undefined,
        paddingVertical: isChip ? theme.spacing[2] : theme.spacing[3],
        paddingHorizontal: theme.spacing[3],
        borderWidth: isChip ? theme.border.width.thin : 0,
        borderColor: getSuggestionColor(theme, colors.border[state]),
        borderRadius: theme.border.radius.small,
        backgroundColor: getSuggestionColor(
          theme,
          pressed && !isDisabled ? colors.background.hover : colors.background[state],
        ),
      })}
      {...makeAccessible({ role: 'button', disabled: isDisabled })}
      {...metaAttribute({ name: MetaConstants.Suggestion, testID })}
      {...makeAnalyticsAttribute(rest)}
    >
      {children}
    </Pressable>
  );
};

export { SuggestionButton };
