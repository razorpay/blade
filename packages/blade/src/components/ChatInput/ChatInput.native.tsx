import React from 'react';
import { ScrollView, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { ChatInputProps } from './types';
import {
  chatInputBorderRadius,
  chatInputCompactRow,
  chatInputMaxTextAreaHeight,
} from './chatInputTokens';
import { ChatInputActionBar } from './ChatInputActionBar';
import { ChatInputButton } from './ChatInputButton';
import { ChatInputSubmit } from './ChatInputSubmit';
import { getChatInputCompactLayout } from './getChatInputCompactLayout';
import { useChatInput } from './useChatInput';
import { useChatInputVariant } from './useChatInputVariant';
import { useTheme } from '~components/BladeProvider';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { IconButton } from '~components/Button/IconButton';
import { FileUploadItem } from '~components/FileUpload/FileUploadItem';
import { CloseIcon, InfoIcon, MicIcon, PaperclipIcon } from '~components/Icons';
import { BaseInput } from '~components/Input/BaseInput/BaseInput';
import { Text } from '~components/Typography';
import { castNativeType, makeSpace } from '~utils';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import getIn from '~utils/lodashButBetter/get';
import { makeAccessible } from '~utils/makeAccessible';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { useId } from '~utils/useId';
import { throwBladeError, logger } from '~utils/logger';
import type { BladeElementRef } from '~utils/types';

const _ChatInput: React.ForwardRefRenderFunction<BladeElementRef, ChatInputProps> = (
  {
    value,
    defaultValue,
    onChange,
    onFocus,
    onBlur,
    onSubmit,
    clearOnSubmit = false,
    placeholder = 'Ask a question...',
    variant,
    size,
    status,
    header,
    isDisabled = false,
    isGenerating = false,
    onStop,
    fileList,
    onFileChange,
    onFileRemove,
    onFileDismiss,
    onFileReupload,
    validationState,
    errorText,
    onErrorDismiss,
    sendIconDirection = 'up',
    showFileUpload,
    hideFileUpload = false,
    autoFocus = false,
    accessibilityLabel = 'Chat input',
    accept: _accept,
    actionMenu,
    commands,
    onCommandSelect,
    maxCount,
    maxSize,
    onFileError,
    dropTarget,
    showAmbientBorder,
    onVoiceInput,
    helpText,
    testID,
    ...rest
  },
  ref,
) => {
  // `hideFileUpload` is deprecated; `showFileUpload` wins when both are set
  const isFileUploadShown = showFileUpload ?? !hideFileUpload;
  const { theme } = useTheme();
  const inputId = useId('chatinput');
  const resolvedVariant = useChatInputVariant({ variant, size });

  if (__DEV__) {
    if (_accept) {
      throwBladeError({
        message:
          'The `accept` prop has no effect on React Native. File filtering should be handled by your file picker (see onFileChange).',
        moduleName: 'ChatInput',
      });
    }
  }

  // Web-only props are ignored here. Say so once per mount, so shared product code gets a signal
  // without the console filling up on every render.
  const hasLoggedWebOnlyPropsRef = React.useRef(false);
  if (__DEV__ && !hasLoggedWebOnlyPropsRef.current) {
    hasLoggedWebOnlyPropsRef.current = true;
    const webOnlyProps = {
      actionMenu,
      commands,
      onCommandSelect,
      maxCount,
      maxSize,
      onFileError,
      dropTarget,
      showAmbientBorder,
    };
    const ignoredProps = Object.keys(webOnlyProps).filter(
      (name) => webOnlyProps[name as keyof typeof webOnlyProps] !== undefined,
    );
    if (ignoredProps.length > 0) {
      logger({
        type: 'warn',
        moduleName: 'ChatInput',
        message: `${ignoredProps
          .map((name) => `\`${name}\``)
          .join(', ')} only work on web and have no effect on React Native.`,
      });
    }
  }

  const themeMotionRef = React.useRef(theme.motion);
  themeMotionRef.current = theme.motion;

  const {
    mergedRef,
    textValue,
    files,
    hasFiles,
    isSubmitDisabled,
    isEmpty,
    resolvedStatus,
    handleTextChange,
    handleSubmit,
    handleRetry,
    canRetry,
    handleFileRemove,
    handleFileDismiss,
  } = useChatInput(
    {
      value,
      defaultValue,
      onChange,
      onSubmit,
      clearOnSubmit,
      fileList,
      onFileRemove,
      onFileDismiss,
      status,
      isGenerating,
      onStop,
    },
    ref,
  );

  const isError = validationState === 'error';

  const errorProgress = useSharedValue(isError ? 1 : 0);
  const [isErrorBannerVisible, setIsErrorBannerVisible] = React.useState(isError);

  React.useEffect(() => {
    const motion = themeMotionRef.current;
    const duration = getIn(motion, 'duration.xmoderate') as number;

    if (isError) {
      setIsErrorBannerVisible(true);
      errorProgress.value = withTiming(1, {
        duration,
        easing: castNativeType(motion.easing.emphasized),
      });
    } else {
      errorProgress.value = withTiming(
        0,
        { duration, easing: castNativeType(motion.easing.emphasized) },
        (finished) => {
          if (finished) {
            runOnJS(setIsErrorBannerVisible)(false);
          }
        },
      );
    }
  }, [isError]);

  // Mirror web's `bottom: calc(100% - 12px)` — overlap the input card by spacing.4 (12px)
  // so the banner's square bottom edge tucks behind the input and the shapes read as one.
  const errorOverlap = getIn(theme, 'spacing.4') as number;

  const errorAnimatedStyle = useAnimatedStyle(() => ({
    opacity: errorProgress.value,
    transform: [{ translateY: errorOverlap + (1 - errorProgress.value) * 20 }],
  }));

  const [inputContainerHeight, setInputContainerHeight] = React.useState(0);

  const fileScrollRef = React.useRef<ScrollView>(null);
  const prevFileCountRef = React.useRef(files.length);

  React.useEffect(() => {
    const prevCount = prevFileCountRef.current;
    prevFileCountRef.current = files.length;
    if (files.length > prevCount) {
      fileScrollRef.current?.scrollToEnd({ animated: true });
    }
  }, [files.length]);

  const filePreviewContent = hasFiles ? (
    <ScrollView
      ref={fileScrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessible={false}
      contentContainerStyle={{
        gap: getIn(theme, 'spacing.3') as number,
        paddingTop: getIn(theme, 'spacing.4') as number,
        paddingHorizontal: getIn(theme, 'spacing.4') as number,
      }}
    >
      {files.map((file, index) => (
        <View key={file.id ?? `${file.name}-${index}`}>
          <FileUploadItem
            _isCompact
            file={file}
            onRemove={() => handleFileRemove(file)}
            onDismiss={() => handleFileDismiss(file)}
            onReupload={onFileReupload ? () => onFileReupload({ file }) : undefined}
          />
        </View>
      ))}
    </ScrollView>
  ) : null;

  // the floating bar is one row too, like variant="compact"
  const isFloating = resolvedVariant === 'floating';
  const isCompact = resolvedVariant !== 'default';
  const compactRow = chatInputCompactRow[isFloating ? 'floating' : 'default'];
  const compactLayout = getChatInputCompactLayout(theme, {
    rowHeight: compactRow.height,
    buttonSize: compactRow.buttonSize,
    trailingButtonCount: 1 + Number(isFileUploadShown) + Number(Boolean(onVoiceInput)),
  });

  // The file button is the only action on native (no actionMenu), so it is a paperclip: on the
  // left of its own toolbar row, and on the right, before the mic, when it shares the row with
  // the text
  const getAttachAction = (buttonSize: 'small' | 'xsmall'): React.ReactElement | null =>
    !isFileUploadShown ? null : (
      <ChatInputButton
        icon={PaperclipIcon}
        size={buttonSize}
        accessibilityLabel="Attach file"
        isDisabled={isDisabled}
        onClick={() => onFileChange?.({ fileList: files })}
      />
    );

  const getSubmitAction = (buttonSize: 'small' | 'xsmall'): React.ReactElement => (
    <ChatInputSubmit
      status={resolvedStatus}
      isEmpty={isEmpty}
      isSubmitDisabled={isSubmitDisabled}
      isDisabled={isDisabled}
      size={buttonSize}
      onSubmit={handleSubmit}
      sendIconDirection={sendIconDirection}
      onRetry={handleRetry}
      canRetry={canRetry}
      onStop={onStop}
    />
  );

  const getVoiceAction = (buttonSize: 'small' | 'xsmall'): React.ReactElement | null =>
    onVoiceInput ? (
      <ChatInputButton
        icon={MicIcon}
        size={buttonSize}
        accessibilityLabel="Voice input"
        isDisabled={isDisabled}
        onClick={() => onVoiceInput()}
      />
    ) : null;

  const actionBarContent = (
    <ChatInputActionBar
      leadingAction={getAttachAction('small')}
      voiceAction={getVoiceAction('small')}
      submitAction={getSubmitAction('small')}
    />
  );

  // one row: the buttons sit inline with the text and stay on the bottom row as it grows
  const compactTrailingAction = (
    <BaseBox
      display="flex"
      paddingBottom={makeSpace(compactLayout.trailingBottomInset)}
      marginLeft={makeSpace(compactLayout.trailingMarginLeft)}
      marginRight={makeSpace(compactLayout.trailingMarginRight)}
      flexDirection="row"
      gap="spacing.3"
    >
      {getAttachAction(compactLayout.buttonSize)}
      {getVoiceAction(compactLayout.buttonSize)}
      {getSubmitAction(compactLayout.buttonSize)}
    </BaseBox>
  );

  const topContent = (
    <>
      {header ? (
        <BaseBox
          display="flex"
          flexDirection="row"
          flexWrap="wrap"
          alignItems="center"
          gap="spacing.3"
          paddingTop="spacing.4"
          paddingX="spacing.4"
        >
          {header}
        </BaseBox>
      ) : null}
      {filePreviewContent}
    </>
  );

  return (
    <BaseBox
      position="relative"
      {...metaAttribute({ name: MetaConstants.ChatInput, testID })}
      {...getStyledProps(rest)}
    >
      {/* the banner is placed from this box's bottom edge, so it holds only the banner and the
          card; help text sits below it and never shifts the banner onto the input */}
      <BaseBox position="relative">
        {/* Error popup — animated above the input */}
        {isErrorBannerVisible && errorText ? (
          <Animated.View
            style={[
              {
                position: 'absolute',
                bottom: inputContainerHeight,
                left: 0,
                right: 0,
                zIndex: 0,
              },
              errorAnimatedStyle,
            ]}
          >
            <BaseBox
              display="flex"
              flexDirection="row"
              alignItems="center"
              gap="spacing.2"
              backgroundColor="feedback.background.negative.subtle"
              paddingX="spacing.4"
              paddingTop="spacing.3"
              paddingBottom="spacing.6"
              borderTopLeftRadius="medium"
              borderTopRightRadius="medium"
              {...makeAccessible({ role: 'alert' })}
            >
              <InfoIcon size="small" color="feedback.icon.negative.intense" />
              <BaseBox flexShrink={1} flexGrow={1}>
                <Text size="small" truncateAfterLines={8} color="feedback.text.negative.intense">
                  {errorText}
                </Text>
              </BaseBox>
              {onErrorDismiss ? (
                <IconButton
                  icon={CloseIcon}
                  size="small"
                  emphasis="intense"
                  accessibilityLabel="Dismiss error"
                  onClick={() => onErrorDismiss()}
                />
              ) : null}
            </BaseBox>
          </Animated.View>
        ) : null}

        <BaseBox
          position="relative"
          zIndex={1}
          onLayout={(e) => setInputContainerHeight(e.nativeEvent.layout.height)}
        >
          <BaseInput
            ref={mergedRef}
            as="textarea"
            id={inputId}
            // floating sits over page content, so it casts a deeper shadow
            elevation={isFloating ? 'highRaised' : 'lowRaised'}
            focusIndicator="border"
            restBorderColor="surface.border.gray.muted"
            label={undefined}
            accessibilityLabel={accessibilityLabel}
            hideLabelText
            hideFormHint
            placeholder={placeholder}
            value={textValue}
            onChange={handleTextChange}
            onFocus={onFocus}
            onBlur={onBlur}
            isDisabled={isDisabled}
            numberOfLines={1}
            autoGrowMaxHeight={chatInputMaxTextAreaHeight}
            // one 20 px line with its padding above and below; BaseInput's default is shorter
            autoGrowMinHeight={
              isCompact
                ? compactLayout.singleRowHeight
                : theme.spacing[5] * 2 + theme.typography.lineHeights[100]
            }
            size="medium"
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus={autoFocus}
            // two-row: 16 px above and below the text, so the space above the text matches the space
            // below the paperclip; one-row centres the line in the row (12 px in the 44 px row, 18 px in
            // the 56 px floating row)
            padding={makeSpace(isCompact ? compactLayout.textAreaPadding : theme.spacing[5])}
            // the two-row layout starts its text 20 px in; the one-row layout keeps BaseInput's padding
            paddingX={isCompact ? undefined : makeSpace(theme.spacing[6])}
            borderRadius={chatInputBorderRadius}
            caretColor="interactive.border.primary.default"
            topContent={topContent}
            bottomContent={isCompact ? undefined : actionBarContent}
            trailingInteractionElement={isCompact ? compactTrailingAction : undefined}
            visualsAlignment={isCompact ? 'bottom' : undefined}
            {...makeAnalyticsAttribute(rest)}
          />
        </BaseBox>
      </BaseBox>

      {helpText ? (
        <BaseBox marginTop="spacing.4" alignItems="center">
          <Text size="small" color="surface.text.gray.muted" textAlign="center">
            {helpText}
          </Text>
        </BaseBox>
      ) : null}
    </BaseBox>
  );
};

const ChatInput = assignWithoutSideEffects(React.forwardRef(_ChatInput), {
  componentId: MetaConstants.ChatInput,
  displayName: 'ChatInput',
});

export { ChatInput };
