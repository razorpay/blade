import React from 'react';
import { Pressable, View } from 'react-native';
import { QuestionnaireRowKey, QuestionnaireRowLabel } from './QuestionnaireRowContent';
import { getRowKeyStyles, getRowStyles, rowTrailingStyles } from './questionnaireRowStyles';
import type { Focusable, QuestionnaireRowProps } from './types';
import { useTheme } from '~components/BladeProvider';
import { ArrowRightIcon } from '~components/Icons';
import { Spinner } from '~components/Spinner';
import { Text } from '~components/Typography';
import { makeAccessible } from '~utils/makeAccessible';

/**
 * Internal: a row that answers a question with one press. Pressing shows the grey fill and arrow
 * that hovering shows on web.
 */
const _QuestionnaireRow: React.ForwardRefRenderFunction<Focusable, QuestionnaireRowProps> = (
  { title, description, number, isSuggested, isSelected, isDisabled, isLoading = false, onPress },
  ref,
) => {
  const { theme } = useTheme();
  // the picked row stays readable while its answer is being sent
  const isMuted = isDisabled && !isSelected;

  return (
    <Pressable
      ref={ref as React.Ref<View>}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => ({
        ...getRowStyles({ theme, isHighlighted: pressed || isSelected }),
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: theme.spacing[3],
        padding: theme.spacing[3],
      })}
      {...makeAccessible({
        role: 'button',
        label: [title, description, isSuggested && 'Suggested'].filter(Boolean).join(', '),
        selected: isSelected,
        disabled: isDisabled,
      })}
    >
      {({ pressed }) => (
        <>
          <View style={getRowKeyStyles({ theme, isHighlighted: pressed || isSelected })}>
            <QuestionnaireRowKey number={number} isMuted={isMuted} />
          </View>
          <View style={{ flex: 1 }}>
            <Text>
              <QuestionnaireRowLabel
                title={title}
                description={description}
                isSuggested={isSuggested}
                isMuted={isMuted}
              />
            </Text>
          </View>
          <View style={rowTrailingStyles}>
            {isLoading ? <Spinner color="primary" accessibilityLabel="Sending" /> : null}
            {pressed && !isLoading ? (
              <ArrowRightIcon size="medium" color="surface.icon.gray.normal" />
            ) : null}
          </View>
        </>
      )}
    </Pressable>
  );
};

const QuestionnaireRow = React.forwardRef(_QuestionnaireRow);

export { QuestionnaireRow };
