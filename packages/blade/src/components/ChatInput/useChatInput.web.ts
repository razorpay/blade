import React from 'react';
import type { ChatInputCommand, ChatInputProps, ChatInputStatus } from './types';
import { chatInputMaxTextAreaHeight } from './chatInputTokens';
import { validateChatInputFiles } from './validateChatInputFiles';
import type { BladeElementRef } from '~utils/types';
import type { BladeFile, BladeFileList } from '~components/FileUpload/types';
import { generateFileId } from '~components/FileUpload/generateFileId';
import { useControllableState } from '~utils/useControllable';
import { useIsMobile } from '~utils/useIsMobile';
import { useMergeRefs } from '~utils/useMergeRefs';
import { useId } from '~utils/useId';
import { useCallbackRef } from '~utils/useCallbackRef';
import { logger } from '~utils/logger';
import { getChatInputIsEmpty, getChatInputSubmitDisabled } from './getChatInputSubmitDisabled';
import { useChatInputSubmit, useChatInputRetry } from './useChatInputSubmit';
import { useChatInputStatus } from './useChatInputStatus';

type UseChatInputProps = Pick<
  ChatInputProps,
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'onSubmit'
  | 'clearOnSubmit'
  | 'isDisabled'
  | 'isGenerating'
  | 'status'
  | 'onStop'
  | 'fileList'
  | 'onFileChange'
  | 'onFileRemove'
  | 'onFileDismiss'
  | 'accept'
  | 'maxCount'
  | 'maxSize'
  | 'onFileError'
  | 'dropTarget'
  | 'suggestions'
  | 'onSuggestionAccept'
  | 'commands'
  | 'onCommandSelect'
  | 'size'
> & {
  /** False when there is no visible way to attach files, so dropped files are not taken */
  canDropFiles?: boolean;
  /** Whether the text box has focus. The slash command list only shows while it does. */
  isFocused?: boolean;
};

type CommandMenuState = {
  isOpen: boolean;
  listboxId: string;
  items: ChatInputCommand[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  getOptionId: (index: number) => string;
  select: (command: ChatInputCommand) => void;
};

const hasFilesInDrag = (event: Pick<DragEvent, 'dataTransfer'>): boolean =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files');

// "/ref" -> "ref". Only the first word after a leading slash counts as a command query.
const getCommandQuery = (text: string): string | null => {
  const match = /^\/(\S*)$/.exec(text);
  return match ? match[1].toLowerCase() : null;
};

const useChatInput = (
  {
    value: controlledValue,
    defaultValue,
    onChange,
    onSubmit,
    clearOnSubmit = false,
    isDisabled = false,
    isGenerating = false,
    status,
    onStop,
    fileList: controlledFileList,
    onFileChange,
    onFileRemove,
    onFileDismiss,
    accept,
    maxCount,
    maxSize,
    onFileError,
    dropTarget = 'input',
    suggestions,
    onSuggestionAccept,
    commands,
    onCommandSelect,
    size = 'medium',
    canDropFiles = true,
    isFocused = false,
  }: UseChatInputProps,
  ref: React.ForwardedRef<BladeElementRef>,
): {
  fileInputRef: React.RefObject<HTMLInputElement>;
  mergedRef: React.RefCallback<BladeElementRef>;
  textValue: string;
  files: BladeFileList;
  activeSuggestionIndex: number;
  setActiveSuggestionIndex: React.Dispatch<React.SetStateAction<number>>;
  hasText: boolean;
  hasFiles: boolean;
  isSubmitDisabled: boolean;
  /**
   * No text and no file: Send is the secondary button
   */
  isEmpty: boolean;
  showGhostSuggestion: boolean;
  resolvedStatus: ChatInputStatus;
  isExpanded: boolean;
  isDraggingFiles: boolean;
  commandMenu: CommandMenuState;
  handleTextChange: (args: { name?: string; value?: string }) => void;
  handleSubmit: () => void;
  handleRetry: () => void;
  canRetry: boolean;
  handleKeyDown: (args: {
    name?: string;
    key?: string;
    code?: string;
    event: React.KeyboardEvent<HTMLInputElement>;
  }) => void;
  handleUploadClick: () => void;
  handleFileInputChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleFileRemove: (file: BladeFile) => void;
  handleFileDismiss: (file: BladeFile) => void;
  handlePaste: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  handleInnerMouseDownCapture: (event: React.MouseEvent) => void;
  dropZoneProps: {
    onDragEnter?: (event: Pick<DragEvent, 'dataTransfer' | 'preventDefault'>) => void;
    onDragOver?: (event: Pick<DragEvent, 'dataTransfer' | 'preventDefault'>) => void;
    onDragLeave?: (event: Pick<DragEvent, 'dataTransfer' | 'preventDefault'>) => void;
    onDrop?: (event: Pick<DragEvent, 'dataTransfer' | 'preventDefault'>) => void;
  };
} => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const textareaRef = React.useRef<BladeElementRef>(null);
  const mergedRef = useMergeRefs(ref, textareaRef);

  const [textValue, setTextValue] = useControllableState({
    value: controlledValue,
    defaultValue: defaultValue ?? '',
    onChange: (newValue) => {
      onChange?.({ value: newValue });
    },
  });

  const [files, setFiles] = useControllableState<BladeFileList>({
    value: controlledFileList,
    defaultValue: controlledFileList ?? [],
  });

  const [activeSuggestionIndex, setActiveSuggestionIndex] = React.useState(0);

  const isMobile = useIsMobile();

  const hasText = textValue.trim().length > 0;
  const hasFiles = files.length > 0;
  const isSubmitDisabled = getChatInputSubmitDisabled(textValue, files);
  const isEmpty = getChatInputIsEmpty(textValue, files);
  const showGhostSuggestion = !hasText && Boolean(suggestions?.length) && !isMobile;
  const resolvedStatus = useChatInputStatus({ status, isGenerating, onStop, onSubmit });

  // size="small" starts as one row and opens into the full layout once the text needs a second
  // line. It stays open until the text is cleared, so it never flips back and forth while typing.
  const [isExpanded, setIsExpanded] = React.useState(false);
  const isSmall = size === 'small';

  const adjustTextareaHeight = React.useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea && textarea instanceof HTMLTextAreaElement) {
      textarea.style.height = 'auto';
      const { scrollHeight } = textarea;
      textarea.style.height = `${Math.min(scrollHeight, chatInputMaxTextAreaHeight)}px`;

      if (isSmall && !isExpanded && typeof window !== 'undefined') {
        const style = window.getComputedStyle(textarea);
        const lineHeight = parseFloat(style.lineHeight);
        const verticalPadding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        if (lineHeight > 0 && scrollHeight - verticalPadding > lineHeight * 1.5) {
          setIsExpanded(true);
        }
      }
    }
  }, [isSmall, isExpanded]);

  React.useEffect(() => {
    if (textValue.length === 0 && isExpanded) {
      setIsExpanded(false);
    }
  }, [textValue, isExpanded]);

  React.useEffect(() => {
    adjustTextareaHeight();
  }, [textValue, isExpanded, adjustTextareaHeight]);

  // Text can re-wrap without the value changing: the textarea gets narrower (container or window
  // resize) or the web font loads after mount. Re-measure then, so wrapped lines are never clipped.
  // Only width changes count, and the re-measure runs on the next frame: changing the observed
  // element's height inside the observer callback makes browsers report a ResizeObserver loop error.
  React.useEffect(() => {
    const textarea = textareaRef.current;
    if (!(textarea instanceof HTMLTextAreaElement)) return undefined;

    let isActive = true;
    void document.fonts?.ready.then(() => {
      if (isActive) adjustTextareaHeight();
    });

    if (typeof ResizeObserver === 'undefined') {
      return () => {
        isActive = false;
      };
    }

    let lastWidth = textarea.clientWidth;
    let frame = 0;
    const resizeObserver = new ResizeObserver(() => {
      if (textarea.clientWidth === lastWidth) return;
      lastWidth = textarea.clientWidth;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(adjustTextareaHeight);
    });
    resizeObserver.observe(textarea);

    return () => {
      isActive = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
    };
  }, [adjustTextareaHeight]);

  const handleTextChange = React.useCallback(
    ({ value: newValue }: { name?: string; value?: string }) => {
      setTextValue(() => newValue ?? '');
    },
    [setTextValue],
  );

  // ---------- files: the picker, paste and drop all go through the same checks ----------
  const addFiles = React.useCallback(
    (incomingFiles: BladeFile[]) => {
      if (incomingFiles.length === 0) return;
      const { acceptedFiles, fileErrors } = validateChatInputFiles({
        incomingFiles,
        existingFileCount: files.length,
        accept,
        maxCount,
        maxSize,
      });

      for (const file of acceptedFiles) {
        if (!file.id) {
          file.id = generateFileId();
        }
      }

      if (acceptedFiles.length > 0) {
        const newFileList = [...files, ...acceptedFiles];
        setFiles(() => newFileList);
        onFileChange?.({ fileList: newFileList });
      }

      // Errors come after onFileChange, so a product that clears its error message when files
      // change still shows the error for a batch where only some files were added.
      for (const fileError of fileErrors) {
        onFileError?.(fileError);
      }
    },
    [files, accept, maxCount, maxSize, onFileError, setFiles, onFileChange],
  );

  const clearFilesForProduct = React.useCallback(() => {
    onFileChange?.({ fileList: [] });
  }, [onFileChange]);

  const { submit, lastSent } = useChatInputSubmit({
    onSubmit,
    clearOnSubmit,
    textValue,
    files,
    setTextValue,
    setFiles,
    isTextControlled: controlledValue !== undefined,
    isFilesControlled: controlledFileList !== undefined,
    onFilesCleared: clearFilesForProduct,
  });

  const handleSubmit = React.useCallback(() => {
    // while the request is on its way, Send is a disabled loader: Enter must not send it twice
    if (isSubmitDisabled || resolvedStatus === 'submitted') return;
    submit({ value: textValue, fileList: files });
  }, [isSubmitDisabled, resolvedStatus, submit, textValue, files]);

  const { handleRetry, canRetry } = useChatInputRetry({
    submit,
    lastSent,
    onSubmit,
    textValue,
    files,
    isSubmitDisabled,
  });

  // ---------- slash commands ----------
  // Picking a command clears the "/..." text, so without a handler a pick would just lose it
  const hasCommandsWithoutHandler = Boolean(commands?.length) && !onCommandSelect;
  React.useEffect(() => {
    if (hasCommandsWithoutHandler) {
      logger({
        type: 'warn',
        moduleName: 'ChatInput',
        message:
          '`commands` is set but `onCommandSelect` is not, so picking a command only clears the text. Pass `onCommandSelect` to run the command.',
      });
    }
  }, [hasCommandsWithoutHandler]);

  const listboxId = useId('chat-input-commands');
  const [commandActiveIndex, setCommandActiveIndex] = React.useState(0);
  const [dismissedCommandText, setDismissedCommandText] = React.useState<string | null>(null);
  const commandQuery = commands?.length ? getCommandQuery(textValue) : null;
  const commandItems = React.useMemo(() => {
    if (commandQuery === null || !commands) return [];
    return commands.filter((command) => {
      const title = command.title.replace(/^\//, '').toLowerCase();
      return command.value.toLowerCase().startsWith(commandQuery) || title.startsWith(commandQuery);
    });
  }, [commands, commandQuery]);
  // closes when focus leaves the box, and opens again when it comes back
  const isCommandMenuOpen =
    commandItems.length > 0 && dismissedCommandText !== textValue && !isDisabled && isFocused;
  // the reset to 0 below runs after render, so keep the index inside a list that just got shorter
  const activeCommandIndex = Math.min(commandActiveIndex, Math.max(commandItems.length - 1, 0));

  React.useEffect(() => {
    setCommandActiveIndex(0);
    // once the text is no longer a command, a later "/" opens the list again, even if it was
    // closed with Escape or Tab for the same text earlier
    if (commandQuery === null) setDismissedCommandText(null);
  }, [commandQuery]);

  const selectCommand = React.useCallback(
    (command: ChatInputCommand) => {
      onCommandSelect?.({ value: command.value });
      setTextValue(() => '');
      setDismissedCommandText(null);
    },
    [onCommandSelect, setTextValue],
  );

  const getOptionId = React.useCallback((index: number) => `${listboxId}-option-${index}`, [
    listboxId,
  ]);

  const handleKeyDown = React.useCallback(
    ({
      event,
    }: {
      name?: string;
      key?: string;
      code?: string;
      event: React.KeyboardEvent<HTMLInputElement>;
    }) => {
      if (!event) return;
      // An input method editor (Chinese, Japanese, Korean, ...) uses Enter to confirm a word.
      // That Enter must not send the message or pick a command.
      const isComposing = event.nativeEvent?.isComposing || event.keyCode === 229;

      if (isCommandMenuOpen && !isComposing) {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setCommandActiveIndex((activeCommandIndex + 1) % commandItems.length);
          return;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setCommandActiveIndex(
            (activeCommandIndex - 1 + commandItems.length) % commandItems.length,
          );
          return;
        }
        // Shift+Enter still adds a new line, as it does everywhere else in the box
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault();
          selectCommand(commandItems[activeCommandIndex]);
          return;
        }
        if (event.key === 'Tab') {
          // Tab keeps its usual meaning: close the list and move focus on
          setDismissedCommandText(textValue);
          return;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          setDismissedCommandText(textValue);
          return;
        }
      }

      if (event.key === 'Enter' && !event.shiftKey) {
        if (isComposing) return;
        event.preventDefault();
        handleSubmit();
        return;
      }

      if (event.key === 'Tab' && showGhostSuggestion && suggestions?.length) {
        event.preventDefault();
        const currentSuggestion = suggestions[activeSuggestionIndex];
        setTextValue(() => currentSuggestion);
        onSuggestionAccept?.({ suggestion: currentSuggestion });
      }
    },
    [
      isCommandMenuOpen,
      commandItems,
      activeCommandIndex,
      selectCommand,
      textValue,
      handleSubmit,
      showGhostSuggestion,
      suggestions,
      activeSuggestionIndex,
      setTextValue,
      onSuggestionAccept,
    ],
  );

  const handleUploadClick = React.useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      addFiles(Array.from(event.target.files ?? []) as BladeFile[]);
      event.target.value = '';
    },
    [addFiles],
  );

  const handleFileRemove = React.useCallback(
    (file: BladeFile) => {
      const newFileList = files.filter((f) => f.id !== file.id);
      setFiles(() => newFileList);
      onFileRemove?.({ file });
    },
    [files, setFiles, onFileRemove],
  );

  const handleFileDismiss = React.useCallback(
    (file: BladeFile) => {
      const newFileList = files.filter((f) => f.id !== file.id);
      setFiles(() => newFileList);
      onFileDismiss?.({ file });
    },
    [files, setFiles, onFileDismiss],
  );

  const handlePaste = React.useCallback(
    (event: React.ClipboardEvent<HTMLInputElement>) => {
      const clipboardFiles = Array.from(event.clipboardData?.files ?? []) as BladeFile[];
      if (clipboardFiles.length === 0) return;
      // Copying from Excel, Word or Numbers puts both text and an image on the clipboard: keep the
      // text pasting as usual and attach the file too. Only a file-only paste is taken over.
      if (!event.clipboardData?.getData?.('text/plain')) {
        event.preventDefault();
      }
      addFiles(clipboardFiles);
    },
    [addFiles],
  );

  // ---------- drop ----------
  const [isDraggingFiles, setIsDraggingFiles] = React.useState(false);
  const dragDepthRef = React.useRef(0);
  const canDrop = !isDisabled && canDropFiles && dropTarget !== 'none';

  // One set of handlers for both drop targets. Only drags that carry files are handled, so
  // dragging text or links keeps working as usual.
  // Stable across re-renders, so a parent re-rendering mid-drag (for example while a reply
  // streams in) doesn't remove and re-add the page listeners and lose the drag
  const addDroppedFiles = useCallbackRef(addFiles);
  // Chrome marks a drag of an image on the page as carrying files, but the drop has none.
  // Only drags from outside the page can bring files, so ignore the ones that start here.
  const isPageDragRef = React.useRef(false);
  const dragHandlers = React.useMemo(() => {
    type DragLikeEvent = Pick<DragEvent, 'dataTransfer' | 'preventDefault'>;
    const isFileDrag = (event: DragLikeEvent): boolean =>
      !isPageDragRef.current && hasFilesInDrag(event);
    return {
      onDragEnter: (event: DragLikeEvent): void => {
        if (!isFileDrag(event)) return;
        dragDepthRef.current += 1;
        setIsDraggingFiles(true);
      },
      onDragOver: (event: DragLikeEvent): void => {
        if (!isFileDrag(event)) return;
        event.preventDefault();
      },
      onDragLeave: (): void => {
        // Count down for every leave once a file drag has started, without checking the drag
        // again: some browsers send the last leave without the file types, which would leave the
        // overlay stuck.
        if (dragDepthRef.current === 0) return;
        dragDepthRef.current -= 1;
        if (dragDepthRef.current === 0) setIsDraggingFiles(false);
      },
      onDrop: (event: DragLikeEvent): void => {
        if (!isFileDrag(event)) return;
        event.preventDefault();
        dragDepthRef.current = 0;
        setIsDraggingFiles(false);
        addDroppedFiles(Array.from(event.dataTransfer?.files ?? []) as BladeFile[]);
      },
    };
  }, [addDroppedFiles]);

  // dropTarget="page": files can be dropped anywhere on the page
  React.useEffect(() => {
    if (dropTarget !== 'page' || !canDrop || typeof window === 'undefined') return undefined;
    const { onDragEnter, onDragOver, onDragLeave, onDrop } = dragHandlers;
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      dragDepthRef.current = 0;
      setIsDraggingFiles(false);
    };
  }, [dropTarget, canDrop, dragHandlers]);

  React.useEffect(() => {
    if (!canDrop || typeof window === 'undefined') return undefined;
    const onDragStart = (): void => {
      isPageDragRef.current = true;
    };
    // dragend can be lost if the dragged element is removed, and mouse events can't fire during
    // a drag, so either one means the page drag is over
    const onDragEnd = (): void => {
      isPageDragRef.current = false;
    };
    window.addEventListener('dragstart', onDragStart, true);
    window.addEventListener('dragend', onDragEnd, true);
    window.addEventListener('mousemove', onDragEnd, true);
    return () => {
      window.removeEventListener('dragstart', onDragStart, true);
      window.removeEventListener('dragend', onDragEnd, true);
      window.removeEventListener('mousemove', onDragEnd, true);
      isPageDragRef.current = false;
    };
  }, [canDrop]);

  // A drag can end without a dragleave reaching ChatInput, for example when it's cancelled with
  // Escape, which left the overlay stuck. Clear it whenever a drag ends anywhere; mouse events
  // don't fire during a drag, so the first one afterwards also means it's over.
  React.useEffect(() => {
    if (!isDraggingFiles || typeof window === 'undefined') return undefined;
    const endDrag = (): void => {
      dragDepthRef.current = 0;
      setIsDraggingFiles(false);
    };
    const endEvents = ['drop', 'dragend', 'mousemove'] as const;
    endEvents.forEach((type) => window.addEventListener(type, endDrag, true));
    return () => endEvents.forEach((type) => window.removeEventListener(type, endDrag, true));
  }, [isDraggingFiles]);

  // If dropping is turned off mid-drag, the leave and drop events stop coming, so clear the
  // overlay here
  React.useEffect(() => {
    if (canDrop) return;
    dragDepthRef.current = 0;
    setIsDraggingFiles(false);
  }, [canDrop]);

  const dropZoneProps = dropTarget === 'input' && canDrop ? dragHandlers : {};

  const handleInnerMouseDownCapture = React.useCallback((event: React.MouseEvent): void => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    // Allow normal behavior when clicking directly inside textarea.
    if (target.closest('textarea')) return;

    // Prevent focus from moving to internal controls (submit/upload/file actions).
    event.preventDefault();
  }, []);

  return {
    fileInputRef,
    mergedRef,
    textValue,
    files,
    activeSuggestionIndex,
    setActiveSuggestionIndex,
    hasText,
    hasFiles,
    isSubmitDisabled,
    isEmpty,
    showGhostSuggestion,
    resolvedStatus,
    isExpanded,
    isDraggingFiles,
    commandMenu: {
      isOpen: isCommandMenuOpen,
      listboxId,
      items: commandItems,
      activeIndex: activeCommandIndex,
      setActiveIndex: setCommandActiveIndex,
      getOptionId,
      select: selectCommand,
    },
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
  };
};

export { useChatInput };
export type { UseChatInputProps };
