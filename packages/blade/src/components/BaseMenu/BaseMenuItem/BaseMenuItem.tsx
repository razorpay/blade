import React from 'react';
import type { BaseMenuItemProps } from '../types';
import { BaseMenuItemContext } from '../BaseMenuContext';
import { StyledMenuItemContainer } from './StyledMenuItemContainer';
import { getMenuItemLabel } from './getMenuItemLabel';
import { itemFirstRowHeight } from './tokens';
import { Box } from '~components/Box';
import BaseBox from '~components/Box/BaseBox';
import { getTextProps, Text } from '~components/Typography';
import { makeAccessible } from '~utils/makeAccessible';
import type { BladeElementRef } from '~utils/types';
import { BaseText } from '~components/Typography/BaseText';
import { useTruncationTitle } from '~utils/useTruncationTitle';
import { isReactNative, makeSize } from '~utils';

const menuItemTitleColor = {
  negative: {
    default: 'feedback.text.negative.intense',
    disabled: 'interactive.text.gray.disabled',
  },
  normal: { default: 'interactive.text.gray.normal', disabled: 'interactive.text.gray.disabled' },
  // With a preview, the title is the caption under it
  withPreview: {
    default: 'interactive.text.gray.subtle',
    disabled: 'interactive.text.gray.disabled',
  },
} as const;

const menuItemDescriptionColor = {
  default: 'interactive.text.gray.muted',
  disabled: 'interactive.text.gray.disabled',
} as const;

// This is the height of item excluding the description to make sure description comes at the bottom and other first row items are center aligned

const _BaseMenuItem: React.ForwardRefRenderFunction<BladeElementRef, BaseMenuItemProps> = (
  {
    title,
    description,
    as,
    leading,
    trailing,
    titleSuffix,
    preview,
    isDisabled,
    selectionType = 'single',
    isSelected,
    isVisible = true,
    color,
    role = 'menuitem',
    children,
    ...props
  },
  ref,
): React.ReactElement => {
  const { containerRef, textRef } = useTruncationTitle({ content: title });
  const hasPreview = Boolean(preview);
  const normalTitleColor = hasPreview ? 'withPreview' : 'normal';
  return (
    <BaseMenuItemContext.Provider value={{ color, isDisabled }}>
      <StyledMenuItemContainer
        ref={ref as never}
        as={as}
        type="button"
        disabled={isDisabled}
        {...makeAccessible({
          role,
          current: role === 'menuitem' || role === 'menuitemcheckbox' ? isSelected : undefined,
          disabled: isDisabled,
          selected: isSelected,
        })}
        // iOS builds a row's name from all the text inside it, including text hidden from screen
        // readers. Naming the row explicitly keeps the preview out of it.
        {...(isReactNative() && hasPreview
          ? makeAccessible({
              label: getMenuItemLabel({ leading, title, titleSuffix, description, trailing }),
            })
          : {})}
        color={color}
        isVisible={isVisible}
        isSelected={isSelected}
        isDisabled={isDisabled}
        selectionType={selectionType}
        {...props}
      >
        {children ? (
          children
        ) : (
          <Box
            display="flex"
            flexDirection="row"
            alignItems="flex-start"
            width="100%"
            justifyContent="flex-start"
          >
            <Box
              display="flex"
              justifyContent="center"
              alignItems="center"
              height={makeSize(itemFirstRowHeight)}
            >
              {leading}
            </Box>
            <Box
              paddingLeft={leading ? 'spacing.3' : 'spacing.0'}
              paddingRight="spacing.3"
              display="flex"
              flexDirection="column"
              // Lets a long preview be cut within the row instead of pushing `trailing` out
              {...(hasPreview ? { flex: 1, minWidth: 'spacing.0' } : {})}
            >
              {hasPreview ? (
                <BaseBox overflow="hidden" {...makeAccessible({ hidden: true })}>
                  {preview}
                </BaseBox>
              ) : null}
              <Box
                display="flex"
                alignItems="center"
                flexDirection="row"
                {...(hasPreview
                  ? { minHeight: makeSize(itemFirstRowHeight) }
                  : { height: makeSize(itemFirstRowHeight) })}
                ref={containerRef as never}
              >
                <BaseText
                  as="p"
                  ref={textRef as never}
                  truncateAfterLines={1}
                  wordBreak="break-all"
                  {...getTextProps({
                    size: hasPreview ? 'small' : 'medium',
                    color:
                      menuItemTitleColor[color === 'negative' ? 'negative' : normalTitleColor][
                        isDisabled ? 'disabled' : 'default'
                      ],
                    weight: 'regular',
                  })}
                >
                  {title}
                </BaseText>
                {titleSuffix}
              </Box>
              <Box>
                {description ? (
                  <Text
                    color={menuItemDescriptionColor[isDisabled ? 'disabled' : 'default']}
                    size="small"
                  >
                    {description}
                  </Text>
                ) : null}
              </Box>
            </Box>
            <Box
              marginLeft="auto"
              display="flex"
              justifyContent="center"
              alignItems="center"
              minHeight={makeSize(itemFirstRowHeight)}
            >
              {trailing}
            </Box>
          </Box>
        )}
      </StyledMenuItemContainer>
    </BaseMenuItemContext.Provider>
  );
};

const BaseMenuItem = React.forwardRef(_BaseMenuItem);

export { BaseMenuItem };
