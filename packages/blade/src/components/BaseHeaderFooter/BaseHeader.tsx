/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import type { ReactDOMAttributes } from '@use-gesture/react/dist/declarations/src/types';
import { Divider } from '~components/Divider';
import type { DividerProps } from '~components/Divider';
import BaseBox from '~components/Box/BaseBox';
import { Heading, Text } from '~components/Typography';
import { IconButton } from '~components/Button/IconButton';
import { ChevronLeftIcon, CloseIcon } from '~components/Icons';
import type { DataAnalyticsAttribute, TestID, ElementTiming } from '~utils/types';
import type { BoxProps } from '~components/Box';
import { Box } from '~components/Box';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { getComponentId } from '~utils/isValidAllowedChildren';
import { isReactNative, makeSize } from '~utils';
import { metaAttribute } from '~utils/metaAttribute';
import { logger, throwBladeError } from '~utils/logger';
import { size as sizeToken } from '~tokens/global';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';

type BaseHeaderProps = {
  title?: string;
  subtitle?: string;
  /**
   * Leading part of the header placed at the left most side of the header
   */
  leading?: React.ReactNode;
  /**
   * Trailing part of the header placed at the right most side of the header
   */
  trailing?: React.ReactNode;
  /**
   * Placed adjacent to the title text
   */
  titleSuffix?: React.ReactNode;
  /**
   * @default true
   */
  showDivider?: boolean;
  /**
   * @default false
   */
  showBackButton?: boolean;

  /**
   * Slot for rendering any trailing interaction element into BaseHeader.
   *
   * E.g. Used in accordion to render CollapsibleChevronIcon
   */
  trailingInteractionElement?: React.ReactNode;

  /**
   * Decides size of the Header
   */
  size?: 'xlarge' | 'large' | 'medium';
  /**
   * @default true
   */
  showCloseButton?: boolean;

  /**
   * Disabled state of BaseHeader
   *
   * @default false
   */
  isDisabled?: boolean;

  paddingX?: BoxProps['paddingX'];
  marginY?: BoxProps['marginY'];
  marginTop?: BoxProps['marginTop'];
  marginBottom?: BoxProps['marginBottom'];
  alignItems?: BoxProps['alignItems'];
  dividerProps?: DividerProps;

  onCloseButtonClick?: () => void;
  onBackButtonClick?: () => void;
  closeButtonRef?: React.MutableRefObject<any>;
  backButtonRef?: React.MutableRefObject<any>;
  metaComponentName?: string;
  /**
   * inner child of BottomSheetHeader. Meant to be used for AutoComplete only
   */
  children?: React.ReactElement | React.ReactElement[];
  /**
   * So we add a wrapper with custom styles in elements like leading, trailing interaction elements and trailing.
   * this props allows you to control that.
   *
   * For example, in Accordion, we add a wrapper with flex to center the icon (in some cases)
   *
   * @default false
   */
  shouldAlignLeadingAndTrailingElementsToCenter?: boolean;
  /**
   * Maximum number of elements accepted in `trailing`.
   *
   * When more than one element is passed, every element must be an icon-only action
   * (IconButton, or a Button with only an `icon`).
   *
   * @default 1
   */
  maxTrailingElements?: 1 | 2;
} & Pick<
  ReactDOMAttributes,
  | 'onClickCapture'
  | 'onKeyDown'
  | 'onKeyUp'
  | 'onLostPointerCapture'
  | 'onPointerCancel'
  | 'onPointerDown'
  | 'onPointerMove'
  | 'onPointerUp'
> &
  TestID &
  ElementTiming &
  DataAnalyticsAttribute;

type TrailingComponents = 'Button' | 'IconButton' | 'Badge' | 'Link' | 'Text' | 'Amount';

const commonCenterBoxProps: BoxProps = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const centerBoxProps: { xlarge: BoxProps; large: BoxProps; medium: BoxProps } = {
  xlarge: {
    ...commonCenterBoxProps,
    height: '28px',
  },
  large: {
    ...commonCenterBoxProps,
    // We want to align title, icon, titleSuffix, trailing, closeButton to baseline
    // But we also want to keep them center aligned to each other
    // So we add a virtual Box around these slots with 28px and center align them to that box
    // We have done similar thing in figma as well (which is where this 28px comes from)
    height: '28px',
  },
  medium: {
    ...commonCenterBoxProps,
    height: '20px',
  },
};

const absolutePositionedButton = {
  position: 'absolute',
  top: 'spacing.0',
  right: 'spacing.0',
} as const;

const sizeTokensMapping = {
  xlarge: {
    title: 'small',
    type: 'heading',
  },
  large: {
    title: 'large',
    type: 'text',
  },
  medium: {
    title: 'medium',
    type: 'text',
  },
} as const;

// prop restriction map for corresponding sub components
const propRestrictionMap = {
  large: {
    Button: {
      size: 'xsmall',
      variant: 'tertiary',
    },
    IconButton: {
      size: 'large',
    },
    Badge: {
      size: 'medium',
    },
    Link: {
      size: 'medium',
    },
    Text: {
      size: 'medium',
      variant: 'body',
    },
    Amount: {
      type: 'body',
      size: 'medium',
    },
  },
  xlarge: {
    Button: {
      size: 'xsmall',
      variant: 'tertiary',
    },
    IconButton: {
      size: 'large',
    },
    Badge: {
      size: 'medium',
    },
    Link: {
      size: 'medium',
    },
    Text: {
      size: 'medium',
      variant: 'body',
    },
    Amount: {
      type: 'body',
      size: 'medium',
    },
  },
  medium: {
    Button: {
      size: 'xsmall',
      variant: 'tertiary',
    },
    IconButton: {
      size: 'large',
    },
    Badge: {
      size: 'small',
    },
    Link: {
      size: 'small',
    },
    Text: {
      size: 'small',
      variant: 'body',
    },
    Amount: {
      type: 'body',
      size: 'small',
    },
  },
} as const;

const isIconOnlyAction = (
  element: React.ReactElement,
  componentType: TrailingComponents,
): boolean => {
  if (componentType === 'IconButton') return true;
  if (componentType === 'Button') {
    return Boolean(element.props?.icon) && !element.props?.children;
  }
  return false;
};

const useTrailingRestriction = ({
  trailing,
  size,
  maxTrailingElements,
}: {
  size: NonNullable<BaseHeaderProps['size']>;
  trailing: BaseHeaderProps['trailing'];
  maxTrailingElements: NonNullable<BaseHeaderProps['maxTrailingElements']>;
}): React.ReactElement[] => {
  const [validatedTrailingComponents, setValidatedTrailingComponents] = React.useState<
    React.ReactElement[]
  >([]);

  // validate and restrict sub component props in trailing prop
  React.useEffect(() => {
    const trailingElements = React.Children.toArray(
      trailing,
    ).filter((child): child is React.ReactElement => React.isValidElement(child));
    const allowedComponents = Object.keys(propRestrictionMap[size]);

    if (__DEV__) {
      if (trailingElements.length > maxTrailingElements) {
        throwBladeError({
          message:
            maxTrailingElements === 1
              ? `Only one of \`${allowedComponents.join(', ')}\` component is accepted as trailing`
              : `Header accepts at most ${maxTrailingElements} elements as trailing, but received ${trailingElements.length}`,
          moduleName: 'Header',
        });
      }
    }

    const hasMultipleElements = trailingElements.length > 1;
    // Over-limit elements throw in dev (above). In production we still render every element instead of
    // dropping extras, so misuse stays visible rather than an action silently disappearing.
    const validatedElements = trailingElements.map((element) => {
      const trailingComponentType = getComponentId(element) as TrailingComponents;
      const restrictedProps = propRestrictionMap[size][trailingComponentType];

      if (__DEV__) {
        if (!restrictedProps) {
          throwBladeError({
            message: `Only one of \`${allowedComponents.join(
              ', ',
            )}\` component is accepted as trailing`,
            moduleName: 'Header',
          });
        }
        if (hasMultipleElements && !isIconOnlyAction(element, trailingComponentType)) {
          throwBladeError({
            message:
              'When passing two elements as trailing, both must be icon-only actions (IconButton, or Button with only an `icon`)',
            moduleName: 'Header',
          });
        }
        // IconButton requires accessibilityLabel by type, but Button doesn't, so check it here
        if (
          hasMultipleElements &&
          trailingComponentType === 'Button' &&
          !element.props?.accessibilityLabel
        ) {
          throwBladeError({
            message:
              'When passing two elements as trailing, an icon-only Button must have an `accessibilityLabel`',
            moduleName: 'Header',
          });
        }
      }

      for (const prop of Object.keys(restrictedProps ?? {})) {
        if (element.props?.hasOwnProperty(prop)) {
          logger({
            message: `Do not pass "${prop}" to "${trailingComponentType}" while inside Header trailing, because we override it.`,
            moduleName: 'Header',
            type: 'warn',
          });
        }
      }
      return React.cloneElement(element, restrictedProps);
    });

    setValidatedTrailingComponents(validatedElements);
  }, [trailing, size, maxTrailingElements]);

  return validatedTrailingComponents;
};

const _BaseHeader = ({
  title,
  subtitle,
  leading,
  titleSuffix,
  trailing,
  showDivider = true,
  showBackButton = false,
  showCloseButton = true,
  onBackButtonClick,
  onCloseButtonClick,
  closeButtonRef,
  backButtonRef,
  testID,
  onClickCapture,
  onKeyDown,
  onKeyUp,
  onLostPointerCapture,
  onPointerCancel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  metaComponentName,
  paddingX,
  marginY,
  marginBottom,
  marginTop,
  size = 'large',
  isDisabled,
  children,
  trailingInteractionElement,
  alignItems = 'flex-start',
  dividerProps,
  shouldAlignLeadingAndTrailingElementsToCenter = false,
  maxTrailingElements = 1,
  ...rest
}: BaseHeaderProps): React.ReactElement => {
  const validatedTrailingComponents = useTrailingRestriction({
    trailing,
    size,
    maxTrailingElements,
  });
  const shouldWrapTitle = titleSuffix && trailing && showBackButton && showCloseButton;
  const hasOnlyChildren = children && !(title || subtitle || titleSuffix || leading);

  const webOnlyEventHandlers: Record<string, any> = isReactNative()
    ? {}
    : {
        onClickCapture,
        onKeyDown,
        onKeyUp,
        onLostPointerCapture,
        onPointerCancel,
        onPointerDown,
        onPointerMove,
        onPointerUp,
      };

  const renderTrailingInteractionElementWithChildren = (): React.ReactNode => {
    if (trailingInteractionElement && children) {
      return (
        <Box
          alignSelf={shouldAlignLeadingAndTrailingElementsToCenter ? 'center' : 'flex-start'}
          {...centerBoxProps[size]}
        >
          {trailingInteractionElement}
        </Box>
      );
    }
    return null;
  };

  const renderTrailingInteractionElementWithoutChildren = (): React.ReactNode => {
    if (trailingInteractionElement && !children) {
      return (
        <Box
          {...centerBoxProps[size]}
          alignSelf={shouldAlignLeadingAndTrailingElementsToCenter ? 'center' : undefined}
        >
          {trailingInteractionElement}
        </Box>
      );
    }
    return null;
  };

  const renderLeadingElement = (): React.ReactNode => {
    if (Boolean(leading)) {
      return (
        <BaseBox
          marginRight="spacing.3"
          {...centerBoxProps[size]}
          alignSelf={shouldAlignLeadingAndTrailingElementsToCenter ? 'center' : undefined}
        >
          {leading}
        </BaseBox>
      );
    }
    return null;
  };

  const renderTrailingElement = (): React.ReactNode => {
    if (validatedTrailingComponents.length === 0) {
      return null;
    }
    // Multiple trailing actions sit in a row, with the same gap as the one between trailing and close button.
    // flexDirection is explicit because React Native defaults to column.
    const hasMultipleTrailingElements = validatedTrailingComponents.length > 1;
    const trailingContent = (
      <Box
        {...centerBoxProps[size]}
        flexDirection={hasMultipleTrailingElements ? 'row' : undefined}
        gap={hasMultipleTrailingElements ? 'spacing.5' : undefined}
      >
        {validatedTrailingComponents}
      </Box>
    );
    if (shouldAlignLeadingAndTrailingElementsToCenter) {
      return (
        <BaseBox marginRight="spacing.5" display="flex" alignItems="center" justifyContent="center">
          {trailingContent}
        </BaseBox>
      );
    }
    return <BaseBox marginRight="spacing.5">{trailingContent}</BaseBox>;
  };

  return (
    <BaseBox
      {...metaAttribute({ name: metaComponentName, testID })}
      {...makeAnalyticsAttribute(rest)}
    >
      <BaseBox
        marginY={marginY ?? { base: 'spacing.5', m: 'spacing.6' }}
        paddingX={paddingX ?? { base: 'spacing.5', m: 'spacing.6' }}
        marginTop={marginTop}
        marginBottom={marginBottom}
        touchAction="none"
        {...webOnlyEventHandlers}
      >
        <BaseBox position="relative" display="flex" flexDirection="row" userSelect="none">
          {showBackButton ? (
            <BaseBox overflow="visible" marginRight="spacing.5">
              <Box {...centerBoxProps[size]}>
                <IconButton
                  ref={backButtonRef}
                  size="large"
                  icon={ChevronLeftIcon}
                  onClick={() => onBackButtonClick?.()}
                  accessibilityLabel="Back"
                />
              </Box>
            </BaseBox>
          ) : null}
          {hasOnlyChildren ? null : (
            <BaseBox
              paddingRight="spacing.5"
              marginRight="auto"
              flex="auto"
              // A long title or subtitle must wrap inside the header, not widen
              // it: as a flex item, its automatic minimum width would otherwise
              // be the content's min-content width. Web only, as the fix is a
              // CSS flex rule.
              minWidth={isReactNative() ? undefined : '0px'}
              display="flex"
              flexDirection="row"
              alignItems={alignItems}
            >
              {renderLeadingElement()}
              <BaseBox flex="auto" minWidth={isReactNative() ? undefined : '0px'}>
                <BaseBox
                  // Explicitly setting maxWidth in React Native because text is not being wrapped properly when multiple fix width components are rendered in header
                  // In web, flex containers seem to work a expected
                  // @todo: resolve this if we figure out some better solution later
                  maxWidth={isReactNative() && shouldWrapTitle ? '100px' : undefined}
                  flexShrink={0}
                  display="flex"
                  flexDirection="row"
                >
                  {title ? (
                    sizeTokensMapping[size].type === 'heading' ? (
                      <Heading
                        as="h2"
                        marginTop={makeSize(sizeToken['1'])}
                        size={sizeTokensMapping[size].title}
                        weight="semibold"
                        color={
                          isDisabled ? 'surface.text.gray.disabled' : 'surface.text.gray.normal'
                        }
                        wordBreak="break-word"
                      >
                        {title}
                      </Heading>
                    ) : (
                      <Text
                        size={sizeTokensMapping[size].title}
                        marginTop={makeSize(sizeToken['1'])}
                        weight="semibold"
                        color={
                          isDisabled ? 'surface.text.gray.disabled' : 'surface.text.gray.normal'
                        }
                        wordBreak="break-word"
                      >
                        {title}
                      </Text>
                    )
                  ) : null}
                  {titleSuffix && (
                    <BaseBox marginLeft="spacing.3">
                      <Box {...centerBoxProps[size]}>{titleSuffix}</Box>
                    </BaseBox>
                  )}
                </BaseBox>
                {subtitle ? (
                  <Text
                    variant="body"
                    size="small"
                    weight="regular"
                    // The title already breaks its words; without this the
                    // subtitle is the one part of the header that can paint
                    // outside the panel when a value has no natural break.
                    wordBreak="break-word"
                    color={isDisabled ? 'surface.text.gray.disabled' : 'surface.text.gray.muted'}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </BaseBox>
            </BaseBox>
          )}
          {renderTrailingElement()}

          {showCloseButton ? (
            <Box {...(hasOnlyChildren ? absolutePositionedButton : centerBoxProps[size])}>
              <IconButton
                ref={closeButtonRef}
                size="large"
                icon={CloseIcon}
                accessibilityLabel="Close"
                onClick={() => onCloseButtonClick?.()}
              />
            </Box>
          ) : null}
          {renderTrailingInteractionElementWithoutChildren()}
        </BaseBox>
        <BaseBox
          display="flex"
          width="100%"
          flexDirection="row"
          alignItems="center"
          justifyContent="space-between"
        >
          <Box width="100%">{children}</Box>
          {renderTrailingInteractionElementWithChildren()}
        </BaseBox>
      </BaseBox>
      {showDivider ? <Divider {...dividerProps} /> : null}
    </BaseBox>
  );
};

const BaseHeader = assignWithoutSideEffects(_BaseHeader, {
  componentId: 'BaseHeader',
});

export type { BaseHeaderProps };
export { BaseHeader };
