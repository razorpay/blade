import React from 'react';
import type { ChatInputProps, ChatInputVariant } from './types';
import { logger } from '~utils/logger';

/**
 * Works out the layout. `variant` wins over the deprecated `size`. `size="small"` is `compact`
 * and `size="medium"` is `default`. In development it warns once per mount when `size` is set.
 * Shared by web and native so the two never drift.
 */
const useChatInputVariant = ({
  variant,
  size,
}: Pick<ChatInputProps, 'variant' | 'size'>): ChatInputVariant => {
  const hasWarnedRef = React.useRef(false);
  React.useEffect(() => {
    if (size === undefined || hasWarnedRef.current) return;
    hasWarnedRef.current = true;
    logger({
      type: 'warn',
      moduleName: 'ChatInput',
      message:
        '`size` is deprecated. Use `variant` instead: `size="small"` is `variant="compact"`, and `size="medium"` is `variant="default"`. Blade removes `size` in the next major version.',
    });
  }, [size]);

  if (variant) return variant;
  return size === 'small' ? 'compact' : 'default';
};

export { useChatInputVariant };
