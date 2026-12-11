import React, { useRef, useEffect } from 'react';
import styled from 'styled-components';
import type { CSSObject } from 'styled-components';
import { AnimatePresence } from 'framer-motion';
import { FloatingDelayGroup } from '@floating-ui/react';
import type { ChatInputProps } from './types';
import { chatInputBorderRadius, chatInputCompactRow, chatInputFocusGrow } from './chatInputTokens';
import { ChatInputActionBar } from './ChatInputActionBar';
import { ChatInputAmbientBorder } from './ChatInputAmbientBorder';
import { ChatInputButton } from './ChatInputButton';
import { ChatInputCommandMenu } from './ChatInputCommandMenu';
import { ChatInputGhostSuggestion } from './ChatInputGhostSuggestion';
import { useChatInputHoverBorder } from './ChatInputHoverBorder';
import { ChatInputSubmit } from './ChatInputSubmit';
import { getChatInputCompactLayout } from './getChatInputCompactLayout';
import { useChatInput } from './useChatInput';
import { useChatInputVariant } from './useChatInputVariant';
import { useTheme } from '~components/BladeProvider';
import type { Theme } from '~components/BladeProvider';
import { BaseMotionBox, BaseMotionEntryExit } from '~components/BaseMotion';
import type { MotionVariantsType } from '~components/BaseMotion';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import { IconButton } from '~components/Button/IconButton';
import { FileUploadItem } from '~components/FileUpload/FileUploadItem';
import { CloseIcon, InfoIcon, MicIcon, PaperclipIcon, PlusIcon } from '~components/Icons';
import { BaseInput } from '~components/Input/BaseInput/BaseInput';
import { baseInputBorderBackgroundMotion } from '~components/Input/BaseInput/baseInputTokens';
import { Menu } from '~components/Menu';
import { Text } from '~components/Typography';
import { castWebType, makeMotionTime, makeSize, makeSpace } from '~utils';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import getIn from '~utils/lodashButBetter/get';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import type { BladeElementRef } from '~utils/types';
import { useMergeRefs } from '~utils/useMergeRefs';
import { useId } from '~utils/useId';
import { msToSeconds } from '~utils/msToSeconds';
import { cssBezierToArray } from '~utils/cssBezierToArray';

const HiddenScrollbarBox = styled(BaseBox)(({ theme }) => ({
  '&::-webkit-scrollbar': { display: 'none' },
  scrollbarWidth: 'none' as const,
  // scrolling sideways also clips vertically, so leave room below for a file's focus ring
  paddingBottom: makeSpace(theme.spacing[3]),
}));

const noFocusGrow = { width: 0, height: 0 };

// the frame's size and the fill's padding for one amount of grow
const getFocusGrowFrame = (grow: { width: number; height: number }): CSSObject => ({
  width: `calc(100% + ${makeSize(grow.width)})`,
  margin: `${makeSize(-grow.height / 2)} ${makeSize(-grow.width / 2)}`,
});
const getFocusGrowFill = (grow: { width: number; height: number }): CSSObject => ({
  padding: `${makeSize(grow.height / 2)} ${makeSize(grow.width / 2)}`,
});

/**
 * `variant="floating"`: the frame grows by `chatInputFocusGrow` while focused, without layout
 * shift. BaseInput's focus ring wrapper (which casts the shadow) reaches out with negative margins
 * and a wider width. The input wrapper inside it (fill and border) pads its content back in by the
 * same amount. The text stays where it was, unscaled, and the space the input takes in the page
 * stays the same, so nothing around it moves. Margin and padding move with the same duration and
 * easing as the focus border, so they cancel out on every frame.
 *
 * With reduced motion, a media rule keeps the frame at its normal size. Its selectors repeat the
 * class once more, so the rule wins over the grow rules and their focus states.
 */
const getFocusGrowStyles = ({ theme, isGrown }: { theme: Theme; isGrown: boolean }): CSSObject => {
  const grow = isGrown ? chatInputFocusGrow : noFocusGrow;
  const motion = baseInputBorderBackgroundMotion[isGrown ? 'enter' : 'exit'];
  const transitionDuration = castWebType(
    makeMotionTime(getIn(theme.motion.duration, motion.duration)),
  );
  const transitionTimingFunction = castWebType(theme.motion.easing[motion.easing]);
  return {
    // doubled to win over BaseInput's own wrapper styles, including their hover and focus states
    '&& .focus-ring-wrapper': {
      ...getFocusGrowFrame(grow),
      transitionProperty: 'width, margin',
      transitionDuration,
      transitionTimingFunction,
    },
    '&& .__blade-base-input-wrapper': {
      boxSizing: 'border-box',
      ...getFocusGrowFill(grow),
      // keep BaseInput's own border and fill transitions
      transitionProperty: 'padding, box-shadow, background-color',
      transitionDuration,
      transitionTimingFunction,
    },
    '@media (prefers-reduced-motion: reduce)': {
      '&&& .focus-ring-wrapper': getFocusGrowFrame(noFocusGrow),
      '&&& .__blade-base-input-wrapper': getFocusGrowFill(noFocusGrow),
    },
  };
};

/**
 * The icon buttons' tooltips only name the button, so they wait longer than Blade's 300 ms before
 * they open. People who know the buttons don't get them while they move to the text. Keyboard
 * focus still opens them at once. Blade's Tooltip reads this from the floating-ui delay group.
 * Only the button groups use it. Other tooltips in ChatInput, such as in `header` or on a file,
 * keep BladeProvider's group.
 */
const ChatInputButtonsDelayGroup = ({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement => {
  const { theme } = useTheme();
  return (
    <FloatingDelayGroup
      delay={{ open: theme.motion.delay.long, close: theme.motion.delay.moderate }}
    >
      {children}
    </FloatingDelayGroup>
  );
};

const ChatInputCardBox = styled(BaseBox)<{
  $isCompactRow: boolean;
  $canGrow: boolean;
  $isGrown: boolean;
}>(({ theme, $isCompactRow, $canGrow, $isGrown }) => ({
  // one row: the placeholder stays on one line, so a long placeholder cannot make the empty
  // composer taller than one row. Overflow is cut off; Safari adds "...", Chrome ignores
  // text-overflow on a textarea placeholder.
  ...($isCompactRow
    ? {
        '& textarea::placeholder': {
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        },
      }
    : {}),
  ...($canGrow ? getFocusGrowStyles({ theme, isGrown: $isGrown }) : {}),
}));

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
    actionMenu,
    commands,
    onCommandSelect,
    maxCount,
    maxSize,
    onFileError,
    dropTarget,
    showAmbientBorder = false,
    onVoiceInput,
    helpText,
    isDisabled = false,
    isGenerating = false,
    onStop,
    fileList,
    onFileChange,
    onFileRemove,
    onFileDismiss,
    onFileReupload,
    accept,
    suggestions,
    onSuggestionAccept,
    validationState,
    errorText,
    onErrorDismiss,
    sendIconDirection = 'up',
    showFileUpload,
    hideFileUpload = false,
    autoFocus = false,
    accessibilityLabel = 'Chat input',
    testID,
    ...rest
  },
  ref,
) => {
  // `hideFileUpload` is deprecated; `showFileUpload` wins when both are set
  const isFileUploadShown = showFileUpload ?? !hideFileUpload;
  const { theme } = useTheme();
  const [isFocused, setIsFocused] = React.useState(false);
  // while focused the border is already blue, so the hover glow steps aside
  const { hoverBorder, isPointerInside } = useChatInputHoverBorder({
    isEnabled: !isDisabled,
    isShown: !isFocused,
  });
  const helpTextId = useId('chat-input-help-text');
  const resolvedVariant = useChatInputVariant({ variant, size });
  // the floating bar grows on focus. A media rule turns the grow off with reduced motion.
  const isFloating = resolvedVariant === 'floating';
  const isCompact = resolvedVariant !== 'default';

  const {
    fileInputRef,
    mergedRef,
    textValue,
    files,
    setActiveSuggestionIndex,
    hasFiles,
    isSubmitDisabled,
    isEmpty,
    showGhostSuggestion,
    resolvedStatus,
    isExpanded,
    isDraggingFiles,
    commandMenu,
    handleTextChange,
    handleSubmit,
    handleRetry,
    canRetry,
    handleKeyDown,
    handleUploadClick,
    handleFileInputChange,
    handleFileRemove,
    handleFileDismiss,
    handlePaste,
    handleInnerMouseDownCapture,
    dropZoneProps,
  } = useChatInput(
    {
      value,
      defaultValue,
      onChange,
      onSubmit,
      clearOnSubmit,
      isDisabled,
      isGenerating,
      status,
      onStop,
      fileList,
      onFileChange,
      onFileRemove,
      onFileDismiss,
      accept,
      maxCount,
      maxSize,
      onFileError,
      dropTarget,
      suggestions,
      onSuggestionAccept,
      commands,
      onCommandSelect,
      // the floating bar starts as one row too, like variant="compact"
      size: isCompact ? 'small' : 'medium',
      // with the paperclip hidden and no actionMenu there is no visible way to attach files, so
      // dropping is off too, unless the product asks for a drop target itself
      canDropFiles: dropTarget !== undefined || isFileUploadShown || Boolean(actionMenu),
      isFocused,
    },
    ref,
  );

  const errorSlideVariants: MotionVariantsType = {
    initial: { opacity: 0 },
    animate: {
      transform: ['translateY(100%)', 'translateY(0%)'],
      opacity: 1,
      transition: {
        duration: msToSeconds(theme.motion.duration.xmoderate),
        ease: cssBezierToArray(castWebType(theme.motion.easing.emphasized)),
      },
    },
    exit: {
      opacity: 0,
      transform: 'translateY(100%)',
      transitionEnd: { transform: 'translateY(100%)' },
      transition: {
        duration: msToSeconds(theme.motion.duration.xmoderate),
        ease: cssBezierToArray(castWebType(theme.motion.easing.emphasized)),
      },
    },
  };

  // the file row pads its bottom for focus rings; this margin takes that space back out of the layout
  const filePreviewBottomOffset = -theme.spacing[3];
  const filePreviewMotionVariants: MotionVariantsType = {
    initial: { height: '0px', marginBottom: '0px', overflow: 'hidden' },
    animate: {
      height: 'auto',
      marginBottom: makeSpace(filePreviewBottomOffset),
      overflow: 'hidden',
      transition: {
        duration: msToSeconds(theme.motion.duration.quick),
        ease: cssBezierToArray(castWebType(theme.motion.easing.emphasized)),
      },
    },
    exit: {
      height: '0px',
      marginBottom: '0px',
      overflow: 'hidden',
      transition: {
        duration: msToSeconds(theme.motion.duration.quick),
        ease: cssBezierToArray(castWebType(theme.motion.easing.emphasized)),
      },
    },
  };

  const inputRef = useRef<BladeElementRef>(null);
  const combinedRef = useMergeRefs(mergedRef, inputRef);
  // BaseInput only links its own help text, so point the text box at ours by hand
  useEffect(() => {
    const input = inputRef.current;
    if (!helpText || !(input instanceof HTMLElement)) return undefined;
    input.setAttribute('aria-describedby', helpTextId);
    return () => input.removeAttribute('aria-describedby');
  }, [helpText, helpTextId]);

  useEffect(() => {
    if (autoFocus && inputRef.current instanceof HTMLElement) {
      inputRef.current.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fileScrollRef = useRef<HTMLDivElement>(null);
  const prevFileCountRef = useRef(files.length);

  useEffect(() => {
    const prevCount = prevFileCountRef.current;
    prevFileCountRef.current = files.length;
    if (files.length > prevCount && fileScrollRef.current) {
      fileScrollRef.current.scrollTo({
        left: fileScrollRef.current.scrollWidth,
        behavior: 'smooth',
      });
    }
  }, [files]);

  // variant="compact" and the floating bar are one row until the text needs a second line; then they
  // use the full layout
  const isCompactRow = isCompact && !isExpanded;
  // One action, the file picker, is a paperclip on the right next to Send. A menu of actions is
  // a "+" on the left.
  const hasAttachAction = !actionMenu && isFileUploadShown;
  const compactRow = chatInputCompactRow[isFloating ? 'floating' : 'default'];
  const compactLayout = getChatInputCompactLayout(theme, {
    rowHeight: compactRow.height,
    buttonSize: compactRow.buttonSize,
    trailingButtonCount: 1 + Number(hasAttachAction) + Number(Boolean(onVoiceInput)),
  });
  // the two-row layout starts its text 20 px in; the one-row layout lines it up after the "+"
  const textPaddingX = isCompactRow ? undefined : makeSpace(theme.spacing[6]);

  const filePreviewContent = (
    <AnimatePresence>
      {hasFiles ? (
        <BaseMotionBox motionVariants={filePreviewMotionVariants}>
          <HiddenScrollbarBox
            ref={fileScrollRef}
            display="flex"
            flexDirection="row"
            gap="spacing.3"
            paddingTop="spacing.4"
            paddingX="spacing.4"
            overflowX="auto"
            height="auto"
            overflowY="hidden"
            flexWrap="nowrap"
          >
            {files.map((file) => (
              <BaseBox key={file.id ?? file.name} flexShrink={0}>
                <FileUploadItem
                  _isCompact
                  file={file}
                  onRemove={() => handleFileRemove(file)}
                  onDismiss={() => handleFileDismiss(file)}
                  onReupload={onFileReupload ? () => onFileReupload({ file }) : undefined}
                />
              </BaseBox>
            ))}
          </HiddenScrollbarBox>
        </BaseMotionBox>
      ) : null}
    </AnimatePresence>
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

  // The "+" on the left opens actionMenu
  const getLeadingAction = (buttonSize: 'small' | 'xsmall'): React.ReactElement | null => {
    if (actionMenu) {
      return (
        <Menu>
          <ChatInputButton
            icon={PlusIcon}
            size={buttonSize}
            accessibilityLabel="Add to chat"
            isDisabled={isDisabled}
          />
          {typeof actionMenu === 'function'
            ? actionMenu({ openFilePicker: handleUploadClick })
            : actionMenu}
        </Menu>
      );
    }
    return null;
  };

  // The paperclip opens the file picker when there is no actionMenu: on the left of its own
  // toolbar row, and on the right, before the mic, when it shares the row with the text
  const getAttachAction = (buttonSize: 'small' | 'xsmall'): React.ReactElement | null => {
    if (!hasAttachAction) return null;
    return (
      <ChatInputButton
        icon={PaperclipIcon}
        size={buttonSize}
        accessibilityLabel="Attach file"
        isDisabled={isDisabled}
        onClick={handleUploadClick}
      />
    );
  };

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

  const compactLeading = getLeadingAction(compactLayout.buttonSize);
  const compactLeadingAction = compactLeading ? (
    <BaseBox
      display="flex"
      paddingLeft={makeSpace(compactLayout.leadingPaddingLeft)}
      paddingBottom={makeSpace(compactLayout.leadingBottomInset)}
      marginRight={makeSpace(compactLayout.leadingMarginRight)}
    >
      <ChatInputButtonsDelayGroup>{compactLeading}</ChatInputButtonsDelayGroup>
    </BaseBox>
  ) : undefined;

  const compactTrailingAction = (
    <BaseBox
      display="flex"
      paddingBottom={makeSpace(compactLayout.trailingBottomInset)}
      marginLeft={makeSpace(compactLayout.trailingMarginLeft)}
      marginRight={makeSpace(compactLayout.trailingMarginRight)}
      gap="spacing.3"
    >
      <ChatInputButtonsDelayGroup>
        {getAttachAction(compactLayout.buttonSize)}
        {getVoiceAction(compactLayout.buttonSize)}
        {getSubmitAction(compactLayout.buttonSize)}
      </ChatInputButtonsDelayGroup>
    </BaseBox>
  );

  const actionBarContent = (
    <ChatInputButtonsDelayGroup>
      <ChatInputActionBar
        leadingAction={getLeadingAction('small') ?? getAttachAction('small')}
        voiceAction={getVoiceAction('small')}
        submitAction={getSubmitAction('small')}
      />
    </ChatInputButtonsDelayGroup>
  );

  const isError = validationState === 'error';
  // two-row: 16 px above and below the text, so the space above the text matches the space below
  // the "+"; one-row centres the line in the row (12 px in the 44 px row, 18 px in the 56 px
  // floating row)
  const textAreaPadding = makeSpace(
    isCompactRow ? compactLayout.textAreaPadding : theme.spacing[5],
  );

  return (
    <BaseBox
      position="relative"
      {...metaAttribute({ name: MetaConstants.ChatInput, testID })}
      {...getStyledProps(rest)}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        // a picker for one file when only one may be attached, as in FileUpload
        multiple={maxCount !== 1}
        onChange={handleFileInputChange}
        disabled={isDisabled}
        style={{ display: 'none' }}
        aria-hidden="true"
      />

      {commandMenu.isOpen ? (
        <ChatInputCommandMenu
          listboxId={commandMenu.listboxId}
          commands={commandMenu.items}
          activeIndex={commandMenu.activeIndex}
          getOptionId={commandMenu.getOptionId}
          onSelect={commandMenu.select}
          onActiveIndexChange={commandMenu.setActiveIndex}
        />
      ) : null}

      <ChatInputCardBox
        $isCompactRow={isCompactRow}
        $canGrow={isFloating}
        $isGrown={isFloating && isFocused}
        position="relative"
        zIndex={1}
        onMouseDownCapture={handleInnerMouseDownCapture}
        {...dropZoneProps}
      >
        <BaseInput
          ref={combinedRef}
          as="textarea"
          id="chat-input"
          // floating sits over page content, so it casts a deeper shadow
          elevation={isFloating ? 'highRaised' : 'lowRaised'}
          focusIndicator="border"
          hoverIndicator="none"
          restBorderColor="surface.border.gray.muted"
          label={undefined}
          accessibilityLabel={accessibilityLabel}
          hideLabelText
          hideFormHint
          placeholder={showGhostSuggestion ? '' : placeholder}
          value={textValue}
          onChange={handleTextChange}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          isDisabled={isDisabled}
          numberOfLines={1}
          size="medium"
          padding={textAreaPadding}
          paddingX={textPaddingX}
          borderRadius={chatInputBorderRadius}
          caretColor="interactive.border.primary.default"
          // with commands, the text box points at the slash command list: aria-haspopup,
          // aria-controls and aria-activedescendant. It stays a textbox, because a combobox role
          // (and aria-expanded) is not allowed on a textarea.
          role={commands?.length ? 'textbox' : undefined}
          hasPopup={commands?.length ? 'listbox' : undefined}
          // aria-controls only while the list is on the page, so it never points at nothing
          popupId={commandMenu.isOpen ? commandMenu.listboxId : undefined}
          activeDescendant={
            commandMenu.isOpen ? commandMenu.getOptionId(commandMenu.activeIndex) : undefined
          }
          topContent={topContent}
          bottomContent={isCompactRow ? undefined : actionBarContent}
          leadingInteractionElement={isCompactRow ? compactLeadingAction : undefined}
          trailingInteractionElement={isCompactRow ? compactTrailingAction : undefined}
          visualsAlignment={isCompactRow ? 'bottom' : undefined}
          inputRowOverlay={
            showGhostSuggestion && suggestions ? (
              <BaseBox
                position="absolute"
                top={textAreaPadding}
                // in the one-row compact size, start where the typed text starts and stop before Send
                left={
                  isCompactRow && compactLeadingAction
                    ? makeSpace(compactLayout.textStartWithLeading)
                    : textPaddingX ?? textAreaPadding
                }
                right={
                  isCompactRow
                    ? makeSpace(compactLayout.textEndBeforeTrailing)
                    : textPaddingX ?? textAreaPadding
                }
                pointerEvents="none"
                zIndex={3}
              >
                <ChatInputGhostSuggestion
                  suggestions={suggestions}
                  isVisible={showGhostSuggestion}
                  onIndexChange={setActiveSuggestionIndex}
                />
              </BaseBox>
            ) : null
          }
          {...makeAnalyticsAttribute(rest)}
        />

        {showAmbientBorder && !isDisabled && !isError && resolvedStatus !== 'error' ? (
          <ChatInputAmbientBorder isHidden={isFocused || isPointerInside} />
        ) : null}

        {isDisabled ? null : hoverBorder}

        {isDraggingFiles ? (
          <BaseBox
            position="absolute"
            top="spacing.0"
            right="spacing.0"
            bottom="spacing.0"
            left="spacing.0"
            zIndex={2}
            display="flex"
            alignItems="center"
            justifyContent="center"
            pointerEvents="none"
            borderRadius={chatInputBorderRadius}
            borderWidth="thin"
            borderStyle="dashed"
            borderColor="interactive.border.primary.default"
            backgroundColor="surface.background.primary.subtle"
          >
            <Text size="medium" weight="medium" color="interactive.text.primary.normal">
              Drop files to attach
            </Text>
          </BaseBox>
        ) : null}
      </ChatInputCardBox>

      {helpText ? (
        <BaseBox id={helpTextId} marginTop="spacing.4" display="flex" justifyContent="center">
          <Text size="small" color="surface.text.gray.muted" textAlign="center">
            {helpText}
          </Text>
        </BaseBox>
      ) : null}

      {/* Error popup — positioned behind the card (zIndex: 0), slides out from behind the top edge */}
      <BaseBox
        position="absolute"
        bottom="calc(100% - 12px)"
        left="spacing.0"
        right="spacing.0"
        zIndex={0}
      >
        <BaseMotionEntryExit motionVariants={errorSlideVariants} isVisible={isError} type="inout">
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
            role="alert"
          >
            <InfoIcon size="small" color="feedback.icon.negative.intense" />
            <Text size="small" truncateAfterLines={8} color="feedback.text.negative.intense">
              {errorText}
            </Text>
            {onErrorDismiss ? (
              <IconButton
                marginLeft="auto"
                icon={CloseIcon}
                size="small"
                emphasis="intense"
                accessibilityLabel="Dismiss error"
                onClick={() => onErrorDismiss()}
              />
            ) : null}
          </BaseBox>
        </BaseMotionEntryExit>
      </BaseBox>
    </BaseBox>
  );
};

const ChatInput = assignWithoutSideEffects(React.forwardRef(_ChatInput), {
  componentId: MetaConstants.ChatInput,
  displayName: 'ChatInput',
});

export { ChatInput };
