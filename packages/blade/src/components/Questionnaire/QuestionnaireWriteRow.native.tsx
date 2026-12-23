import React from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { QuestionnaireRowKey } from './QuestionnaireRowContent';
import type { Focusable, QuestionnaireWriteRowProps } from './types';
import { useTheme } from '~components/BladeProvider';
import { ArrowRightIcon } from '~components/Icons';
import { Spinner } from '~components/Spinner';
import { size } from '~tokens/global';
import { makeAccessible } from '~utils/makeAccessible';

/**
 * Internal: the "Something else" row, which is itself a text field. The keyboard's Done key submits,
 * and so does the arrow a single choice shows once there is text.
 */
const _QuestionnaireWriteRow: React.ForwardRefRenderFunction<
  Focusable,
  QuestionnaireWriteRowProps
> = ({ text, isSingle, isDisabled, isLoading, onChange, onSubmit }, ref) => {
  const { theme } = useTheme();
  const [isFocused, setIsFocused] = React.useState(false);
  const isSelected = text.trim().length > 0;
  const isMuted = isDisabled && !isSelected;
  const isHighlighted = isFocused || isSelected;
  const grey = theme.colors.interactive.background.gray.default;
  const { fonts, lineHeights } = theme.typography;
  const textColors = theme.colors.surface.text.gray;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: theme.spacing[isSingle ? 3 : 2],
        // the field has the row's space above and below, so pressing there focuses it too
        paddingHorizontal: theme.spacing[3],
        borderRadius: theme.border.radius.small,
        backgroundColor: isHighlighted ? grey : 'transparent',
      }}
    >
      <View
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          width: size[20],
          height: size[20],
          marginVertical: theme.spacing[3],
          borderRadius: theme.border.radius.xsmall,
          backgroundColor: isHighlighted ? theme.colors.surface.background.gray.intense : grey,
        }}
      >
        <QuestionnaireRowKey isMuted={isMuted} />
      </View>
      <TextInput
        ref={ref as React.Ref<TextInput>}
        multiline
        blurOnSubmit
        returnKeyType="done"
        value={text}
        placeholder="Something else"
        placeholderTextColor={isMuted ? textColors.disabled : textColors.muted}
        editable={!isDisabled}
        onChangeText={onChange}
        onSubmitEditing={() => {
          if (isSelected) onSubmit();
        }}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        style={{
          flex: 1,
          paddingTop: theme.spacing[3],
          paddingBottom: theme.spacing[3],
          paddingHorizontal: 0,
          textAlignVertical: 'top',
          color: textColors.normal,
          fontFamily: fonts.family.text,
          fontSize: fonts.size[100],
          lineHeight: lineHeights[100],
        }}
        {...makeAccessible({ label: 'Something else', disabled: isDisabled })}
      />
      {isSingle ? (
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            width: size[16],
            height: size[20],
            marginVertical: theme.spacing[3],
          }}
        >
          {isLoading ? <Spinner color="primary" accessibilityLabel="Sending" /> : null}
          {isSelected && !isDisabled ? (
            <Pressable
              onPress={onSubmit}
              hitSlop={theme.spacing[4]}
              {...makeAccessible({ role: 'button', label: 'Submit' })}
            >
              <ArrowRightIcon size="medium" color="surface.icon.gray.normal" />
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const QuestionnaireWriteRow = React.forwardRef(_QuestionnaireWriteRow);

export { QuestionnaireWriteRow };
