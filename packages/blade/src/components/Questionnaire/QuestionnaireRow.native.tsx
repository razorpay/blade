import React from 'react';
import { Pressable, View } from 'react-native';
import { QuestionnaireRowKey, QuestionnaireRowLabel } from './QuestionnaireRowContent';
import type { Focusable, QuestionnaireRowProps } from './types';
import { useTheme } from '~components/BladeProvider';
import { ArrowRightIcon } from '~components/Icons';
import { Spinner } from '~components/Spinner';
import { Text } from '~components/Typography';
import { size } from '~tokens/global';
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
  const grey = theme.colors.interactive.background.gray.default;

  return (
    <Pressable
      ref={ref as React.Ref<View>}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: theme.spacing[3],
        padding: theme.spacing[3],
        borderRadius: theme.border.radius.small,
        backgroundColor: pressed || isSelected ? grey : 'transparent',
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
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: size[20],
              height: size[20],
              borderRadius: theme.border.radius.xsmall,
              backgroundColor:
                pressed || isSelected ? theme.colors.surface.background.gray.intense : grey,
            }}
          >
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
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: size[16],
              height: size[20],
            }}
          >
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
