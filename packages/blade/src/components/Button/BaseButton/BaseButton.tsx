/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import styled from 'styled-components';
import type { GestureResponderEvent } from 'react-native';
import StyledBaseButton from './StyledBaseButton';
import type { ButtonTypography, ButtonBoxShadow } from './buttonTokens';
import {
  textColor,
  backgroundGradient,
  boxShadow,
  loaderColor,
  getLoaderColorToken,
  buttonIconOnlySizeToIconSizeMap,
  typography as buttonTypography,
  minHeight as buttonMinHeight,
  buttonSizeToIconSizeMap,
  buttonSizeToLoaderSizeMap,
  buttonPadding,
  buttonIconOnlyHeightWidth,
  buttonBorderRadius,
  isFilledNeutral,
} from './buttonTokens';
import type { BaseButtonStyleProps, IconColor } from './types';
import AnimatedButtonContent from './AnimatedButtonContent';
import type { DotNotationToken } from '~utils/lodashButBetter/get';
import getIn from '~utils/lodashButBetter/get';
import { focusRingColorTokens } from '~utils/getFocusRingStyles/focusRingTokens';
import type { BaseLinkProps } from '~components/Link/BaseLink';
import type { Theme } from '~components/BladeProvider';
import type { IconComponent, IconSize } from '~components/Icons';
import type { Platform } from '~utils';
import { isReactNative } from '~utils';
import type { StyledPropsBlade } from '~components/Box/styledProps';
import { useButtonGroupContext } from '~components/ButtonGroup/ButtonGroupContext';
import { getStyledProps } from '~components/Box/styledProps';
import { BaseText } from '~components/Typography/BaseText';
import { useTheme } from '~components/BladeProvider';
import { announce } from '~components/LiveAnnouncer';
import type { BaseSpinnerProps } from '~components/Spinner/BaseSpinner';
import { DotLoader } from '~components/DotLoader';
import type { BaseBoxProps } from '~components/Box/BaseBox';
import BaseBox from '~components/Box/BaseBox';
import type {
  BladeElementRef,
  DataAnalyticsAttribute,
  StringChildrenType,
  TestID,
} from '~utils/types';
import type { BaseTextProps } from '~components/Typography/BaseText/types';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { usePrevious } from '~utils/usePrevious';
import { makeSize } from '~utils/makeSize';
import { makeBorderSize } from '~utils/makeBorderSize';
import type { AccessibilityProps } from '~utils/makeAccessible';
import { makeAccessible } from '~utils/makeAccessible';
import { makeSpace } from '~utils/makeSpace';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { getStringFromReactText } from '~src/utils/getStringChildren';
import type { BladeCommonEvents } from '~components/types';
import { logger, throwBladeError } from '~utils/logger';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { ButtonRazorSense } from '~components/Spark/ButtonRazorSense';
import { ButtonRay, BUTTON_RAY_VARIANTS } from '~components/Spark/ButtonRay';
import type { ButtonRayVariant } from '~components/Spark/ButtonRay';

/**
 * Button's hover effects (web): `razorsense` plays RazorSense on the neutral primary button; `ray-<action>` brings Ray to a secondary
 * button, doing that action (`ray-investigate`: he searches with his magnifying glass). More Ray actions will come as new values.
 */
export type ButtonHoverEffect = 'razorsense' | `ray-${ButtonRayVariant}`;

// (one list: a new Ray action in BUTTON_RAY_VARIANTS is a new value here and in the type at once)
const HOVER_EFFECTS: readonly ButtonHoverEffect[] = [
  'razorsense',
  ...BUTTON_RAY_VARIANTS.map((action) => `ray-${action}` as const),
];

type BaseButtonCommonProps = {
  href?: BaseLinkProps['href'];
  target?: BaseLinkProps['target'];
  rel?: BaseLinkProps['rel'];
  size?: 'xsmall' | 'small' | 'medium' | 'large';
  id?: string;
  tabIndex?: BaseBoxProps['tabIndex'];
  iconPosition?: 'left' | 'right';
  isDisabled?: boolean;
  isFullWidth?: boolean;
  onKeyDown?: Platform.Select<{
    native: (event: GestureResponderEvent) => void;
    web: (event: React.KeyboardEvent<HTMLButtonElement>) => void;
  }>;
  onClick?: Platform.Select<{
    native: (event: GestureResponderEvent) => void;
    web: (event: React.MouseEvent<HTMLButtonElement>) => void;
  }>;
  type?: 'button' | 'reset' | 'submit';
  isLoading?: boolean;
  accessibilityProps?: Partial<AccessibilityProps>;
  variant?: 'primary' | 'secondary' | 'tertiary';
  color?:
    | 'primary'
    | 'white'
    | 'positive'
    | 'negative'
    | 'notice'
    | 'information'
    | 'neutral'
    | 'transparent';
  /**
   * Overrides the size-derived border radius. Used by FloatingActionButton to
   * render a pill. `round` is excluded because a percentage radius distorts on
   * a non-square button.
   */
  _borderRadius?: Exclude<keyof Theme['border']['radius'], 'round'>;
  /**
   * Overrides the size-derived icon size. Used by FloatingActionButton, whose
   * icon is larger than a `size="large"` Button's.
   */
  _iconSize?: IconSize;
  /**
   * Overrides the color of the loading indicator. Used by FloatingActionButton,
   * whose contrast requirements differ from `Button`'s.
   */
  _spinnerColor?: BaseSpinnerProps['color'];
  /**
   * A hover effect (web), on hover or keyboard focus. `razorsense`: RazorSense; only for `variant="primary"` with `color="neutral"`, up to 300px
   * wide, not inside a ButtonGroup or on a full-width button. `ray-<action>`: RazorSense, a text wash, and the button widens for
   * Ray, who does that action; only for `variant="secondary"` with the default `color="primary"`, at any size (it all scales with the
   * button's height).
   */
  hoverEffect?: ButtonHoverEffect;
} & TestID &
  StyledPropsBlade &
  BladeCommonEvents;

/*
Mandatory children prop when icon is not provided
*/
type BaseButtonWithoutIconProps = BaseButtonCommonProps & {
  icon?: undefined;
  children: StringChildrenType;
} & DataAnalyticsAttribute;

/*
 Optional children prop when icon is provided
*/
type BaseButtonWithIconProps = BaseButtonCommonProps & {
  icon: IconComponent;
  children?: StringChildrenType;
} & DataAnalyticsAttribute;

/*
 With or without icon prop. We need at least an icon or a children prop present.
*/
export type BaseButtonProps = BaseButtonWithIconProps | BaseButtonWithoutIconProps;

type BaseButtonColorTokenModifiers = {
  variant: NonNullable<BaseButtonProps['variant']>;
  state: 'default' | 'hover' | 'focus' | 'disabled';
  color: BaseButtonProps['color'];
};

/**
 * `white` and `transparent` are not feedback colors, so the token factories are
 * still called with `primary` and the value is looked up under its own key
 * instead of under `base`.
 */
const isStaticOrTransparentColor = (
  color: BaseButtonProps['color'],
): color is 'white' | 'transparent' => color === 'white' || color === 'transparent';

const getLoaderColor = ({
  variant,
  color,
}: {
  variant: NonNullable<BaseButtonProps['variant']>;
  color: NonNullable<BaseButtonProps['color']>;
}): BaseSpinnerProps['color'] => {
  if (color !== 'primary' && color !== 'transparent' && color in loaderColor) {
    return loaderColor[color as Exclude<keyof typeof loaderColor, 'base'>][
      variant as 'primary' | 'secondary'
    ];
  }

  return loaderColor.base[variant];
};

const getRenderElement = (href?: string): 'a' | 'button' | undefined => {
  if (isReactNative()) {
    return undefined; // as property doesn't work with react native
  }

  if (href) {
    return 'a';
  }

  return 'button';
};

export const getBackgroundColorToken = ({
  variant,
  state,
  color,
}: BaseButtonColorTokenModifiers) => {
  const _state = state === 'focus' || state === 'hover' ? 'highlighted' : state;

  // For white and transparent colors, we use 'primary' as the base color
  // since the actual token lookup uses the white/transparent specific paths
  const gradientColor = isStaticOrTransparentColor(color) || !color ? 'primary' : color;
  const tokens = backgroundGradient(gradientColor);

  if (color === 'white') {
    return tokens.white[variant][_state];
  }

  if (color === 'transparent') {
    if (variant !== 'tertiary') {
      throw new Error(
        `Transparent color can only be used with tertiary variant but received "${variant}"`,
      );
    }
    return tokens.base.transparent[_state];
  }

  if (color && color !== 'primary') {
    if (variant === 'tertiary') {
      throw new Error(
        `Tertiary variant can only be used with color: "primary" or "white" but received "${color}"`,
      );
    }
  }

  return tokens.base[variant][_state];
};

export const getBoxShadowToken = ({
  variant,
  state,
  color,
}: BaseButtonColorTokenModifiers): ButtonBoxShadow => {
  const _state = state === 'focus' || state === 'hover' ? 'highlighted' : state;
  const tokenColor = isStaticOrTransparentColor(color) || !color ? 'primary' : color;
  const tokens = boxShadow(tokenColor);

  if (color === 'white') {
    return tokens.white[variant][_state];
  }

  if (isFilledNeutral(color, variant)) {
    return tokens.neutral.primary[_state];
  }

  if (color === 'transparent') {
    if (variant !== 'tertiary') {
      throw new Error(
        `Transparent color can only be used with tertiary variant but received "${variant}"`,
      );
    }
    return tokens.base.transparent[_state];
  }

  return tokens.base[variant][_state];
};

export const getTextColorToken = ({
  property,
  variant,
  state,
  color,
}: BaseButtonColorTokenModifiers & {
  property: 'icon' | 'text';
}): DotNotationToken<Theme['colors']> => {
  const tokens = textColor(property);
  const _state = state === 'focus' || state === 'hover' ? 'highlighted' : state;

  if (color === 'white') {
    return tokens.white[variant][_state];
  }

  if (isFilledNeutral(color, variant)) {
    return tokens.neutral.primary[_state];
  }

  if (color === 'transparent') {
    if (variant !== 'tertiary') {
      throw new Error(
        `Transparent color can only be used with tertiary variant but received "${variant}"`,
      );
    }
    return tokens.transparent.tertiary[_state];
  }

  if (color && color !== 'primary') {
    if (variant === 'tertiary') {
      throw new Error(
        `Tertiary variant can only be used with color: "primary" or "white" but received "${color}"`,
      );
    }
    return tokens.color(color)[variant][_state];
  }

  return tokens.base[variant][_state];
};

const getProps = ({
  buttonTypographyTokens,
  childrenString,
  isDisabled,
  size,
  theme,
  variant,
  color,
  hasIcon,
  _borderRadius,
  _iconSize,
}: {
  buttonTypographyTokens: ButtonTypography;
  childrenString?: string;
  isDisabled: boolean;
  hasIcon: boolean;
  theme: Theme;
  size: NonNullable<BaseButtonProps['size']>;
  variant: NonNullable<BaseButtonProps['variant']>;
  color: BaseButtonProps['color'];
  _borderRadius?: BaseButtonCommonProps['_borderRadius'];
  _iconSize?: BaseButtonCommonProps['_iconSize'];
}): BaseButtonStyleProps => {
  if (
    variant === 'tertiary' &&
    color !== 'primary' &&
    color !== 'white' &&
    color !== 'transparent'
  ) {
    throwBladeError({
      moduleName: 'BaseButton',
      message: `Tertiary variant can only be used with color: "primary" or "white" or "transparent" but received "${color}"`,
    });
  }

  if (color === 'neutral' && variant !== 'primary') {
    throwBladeError({
      moduleName: 'BaseButton',
      message: `Neutral color can only be used with variant: "primary" but received "${variant}"`,
    });
  }

  const isIconOnly = hasIcon && (!childrenString || childrenString?.trim().length === 0);

  // Resolve background value - either a gradient string or a token path
  const resolveBackgroundValue = (value: string): string => {
    if (value.startsWith('linear-gradient')) {
      return value;
    }
    return getIn(theme.colors, value as DotNotationToken<Theme['colors']>);
  };

  const getDefaultBackground = (): string => {
    return resolveBackgroundValue(getBackgroundColorToken({ variant, color, state: 'default' }));
  };

  const getBoxShadow = (
    state: 'default' | 'hover' | 'focus' | 'disabled',
    btnColor: BaseButtonProps['color'],
  ): string | undefined => {
    const shadowTokens = getBoxShadowToken({ variant, color: btnColor, state });

    if (shadowTokens.length === 0) {
      return undefined;
    }

    const shadows = shadowTokens.map((shadow) => {
      const resolvedColor = getIn(theme.colors, shadow.color);
      return `inset 0 ${shadow.y}px ${shadow.blur}px ${shadow.spread}px ${resolvedColor}`;
    });

    return shadows.join(', ');
  };

  const getNativeShadowColors = (
    btnColor: BaseButtonProps['color'],
  ): {
    shadowHighlightColor?: string;
    shadowHighlightHeight?: number;
    shadowBottomColor?: string;
    shadowBottomHeight?: number;
    shadowBorderColor?: string;
    /**
     * Border color from the highlighted/focus box-shadow tokens. Used on press
     * to match web `&:active { boxShadow: focusBoxShadow }` (e.g. secondary/
     * tertiary gray.default → gray.highlighted).
     */
    focusShadowBorderColor?: string;
    shadowRingWidth?: number;
    isShadowGradientVisible?: boolean;
  } => {
    const resolveShadowColors = (
      shadowTokens: ReturnType<typeof getBoxShadowToken>,
    ): {
      highlightColor?: string;
      bottomColor?: string;
      borderColor?: string;
      highlightHeight: number;
      bottomHeight: number;
      ringWidth: number;
    } => {
      let highlightColor: string | undefined,
        bottomColor: string | undefined,
        borderColor: string | undefined;
      let highlightHeight = 0;
      let bottomHeight = 0;
      let ringWidth = 0;

      for (const shadow of shadowTokens) {
        const resolved = getIn(theme.colors, shadow.color);
        if (shadow.y > 0 && !highlightColor) {
          highlightColor = resolved;
          highlightHeight = shadow.y;
        } else if (shadow.y < 0 && !bottomColor) {
          bottomColor = resolved;
          bottomHeight = Math.abs(shadow.y);
        } else if (shadow.spread > 0 && !borderColor) {
          borderColor = resolved;
          ringWidth = shadow.spread;
        }
      }

      return { highlightColor, bottomColor, borderColor, highlightHeight, bottomHeight, ringWidth };
    };

    const defaultColors = resolveShadowColors(
      getBoxShadowToken({ variant, color: btnColor, state: 'default' }),
    );
    if (!defaultColors.highlightColor && !defaultColors.bottomColor && !defaultColors.borderColor) {
      return {};
    }

    const focusColors = resolveShadowColors(
      getBoxShadowToken({ variant, color: btnColor, state: 'focus' }),
    );

    return {
      shadowHighlightColor: defaultColors.highlightColor,
      shadowHighlightHeight:
        defaultColors.highlightHeight !== 0 ? defaultColors.highlightHeight : undefined,
      shadowBottomColor: defaultColors.bottomColor,
      shadowBottomHeight: defaultColors.bottomHeight !== 0 ? defaultColors.bottomHeight : undefined,
      shadowBorderColor: defaultColors.borderColor,
      focusShadowBorderColor: focusColors.borderColor,
      shadowRingWidth: defaultColors.ringWidth !== 0 ? defaultColors.ringWidth : undefined,
      isShadowGradientVisible: variant === 'primary',
    };
  };

  const props: BaseButtonStyleProps = {
    iconSize:
      _iconSize ??
      (isIconOnly ? buttonIconOnlySizeToIconSizeMap[size] : buttonSizeToIconSizeMap[size]),
    loaderSize: buttonSizeToLoaderSizeMap[size],
    fontSize: buttonTypographyTokens.fonts.size[size],
    lineHeight: buttonTypographyTokens.lineHeights[size],
    minHeight: makeSize(buttonMinHeight[size]),
    height: isIconOnly ? buttonIconOnlyHeightWidth[size] : undefined,
    width: isIconOnly ? buttonIconOnlyHeightWidth[size] : undefined,
    iconColor: getTextColorToken({
      property: 'icon',
      variant,
      color,
      state: 'default',
    }) as IconColor,
    textColor: getTextColorToken({
      property: 'text',
      variant,
      color,
      state: 'default',
    }) as BaseTextProps['color'],
    buttonPaddingTop: isIconOnly ? makeSpace(0) : makeSpace(theme.spacing[buttonPadding[size].top]),
    buttonPaddingBottom: isIconOnly
      ? makeSpace(0)
      : makeSpace(theme.spacing[buttonPadding[size].bottom]),
    buttonPaddingLeft: isIconOnly
      ? makeSpace(0)
      : makeSpace(theme.spacing[buttonPadding[size].left]),
    buttonPaddingRight: isIconOnly
      ? makeSpace(0)
      : makeSpace(theme.spacing[buttonPadding[size].right]),
    text: childrenString?.trim(),
    defaultBackgroundColor: getDefaultBackground(),
    defaultBoxShadow: getBoxShadow('default', color),
    hoverBackgroundColor: resolveBackgroundValue(
      getBackgroundColorToken({ variant, color, state: 'hover' }),
    ),
    hoverBoxShadow: getBoxShadow('hover', color),
    hoverIconColor: getIn(
      theme.colors,
      getTextColorToken({
        property: 'icon',
        variant,
        color,
        state: 'hover',
      }),
    ),
    focusBackgroundColor: resolveBackgroundValue(
      getBackgroundColorToken({ variant, color, state: 'focus' }),
    ),
    focusBoxShadow: getBoxShadow('focus', color),
    // The system focus ring is a faded primary blue, which the design replaces
    // with a faded neutral ring on the filled neutral surface.
    focusRingColor: getIn(
      theme.colors,
      focusRingColorTokens[isFilledNeutral(color, variant) ? 'neutral' : 'primary'],
    ),
    borderRadius: makeBorderSize(theme.border.radius[_borderRadius ?? buttonBorderRadius[size]]),
    motionDuration: 'duration.xquick',
    motionEasing: 'easing.standard',
    ...(isReactNative() && !isDisabled ? getNativeShadowColors(color) : {}),
  };

  if (isDisabled) {
    const disabledBackgroundColor = resolveBackgroundValue(
      getBackgroundColorToken({ variant, color, state: 'disabled' }),
    );
    props.iconColor = getTextColorToken({
      property: 'icon',
      variant,
      color,
      state: 'disabled',
    }) as IconColor;
    props.textColor = getTextColorToken({
      property: 'text',
      variant,
      color,
      state: 'disabled',
    }) as BaseTextProps['color'];
    props.defaultBackgroundColor = disabledBackgroundColor;
    props.defaultBoxShadow = getBoxShadow('disabled', color);
    props.hoverBackgroundColor = disabledBackgroundColor;
    props.hoverBoxShadow = getBoxShadow('disabled', color);
    props.focusBackgroundColor = disabledBackgroundColor;
    props.focusBoxShadow = getBoxShadow('disabled', color);
  }

  return props;
};

const ButtonContent = styled(BaseBox)<{ isHidden: boolean }>(({ isHidden }) => ({
  opacity: isHidden ? 0 : 1,
}));

const _BaseButton: React.ForwardRefRenderFunction<BladeElementRef, BaseButtonProps> = (
  {
    href,
    target,
    rel,
    tabIndex,
    id,
    variant = 'primary',
    color = 'primary',
    size = 'medium',
    icon: Icon,
    iconPosition = 'left',
    isDisabled = false,
    isFullWidth = false,
    isLoading = false,
    onClick,
    onBlur,
    onKeyDown,
    type = 'button',
    children,
    testID,
    onFocus,
    onMouseLeave,
    onMouseMove,
    onMouseDown,
    onPointerDown,
    onPointerEnter,
    accessibilityProps,
    onTouchEnd,
    onTouchStart,
    _borderRadius,
    _iconSize,
    _spinnerColor,
    hoverEffect,
    ...rest
  },
  ref,
) => {
  const { theme } = useTheme();
  const buttonGroupProps = useButtonGroupContext();
  const [isPressed, setIsPressed] = React.useState(false);
  const isLink = Boolean(href);
  const childrenString = getStringFromReactText(children);
  const isChildrenComponent = React.isValidElement(children);

  // Button cannot be disabled when its rendered as Link
  // button should be allowed to be disabled in any case...
  // either through button group or we should allow to disable an individual button
  const disabled = buttonGroupProps.isDisabled || isLoading || (isDisabled && !isLink);
  // a hover effect never plays on a disabled button, a link's included: Blade keeps a link enabled (and its look), but an app that
  // disables an AI action (Ray down, the merchant offline) means it to stop inviting a hover
  const isHoverEffectEnabled = !disabled && !isDisabled;
  const isInsideButtonGroup = Boolean(buttonGroupProps.isInsideButtonGroup);
  const isHoverEffectKnown = hoverEffect !== undefined && HOVER_EFFECTS.includes(hoverEffect);
  const hasRazorSense = hoverEffect === 'razorsense';
  // ('ray-investigate': Ray, investigating)
  const rayVariant =
    isHoverEffectKnown && hoverEffect.startsWith('ray-')
      ? (hoverEffect.slice('ray-'.length) as ButtonRayVariant)
      : undefined;
  const hasRay = Boolean(rayVariant);
  if (__DEV__ && hoverEffect !== undefined && !isHoverEffectKnown) {
    throwBladeError({
      moduleName: 'BaseButton',
      message: `hoverEffect must be one of ${HOVER_EFFECTS.map((value) => `"${value}"`).join(
        ', ',
      )} but received "${hoverEffect}"`,
    });
  }
  // a hover effect on the wrong button is a mistake, loud as the neutral and tertiary colors are; checked against the Button's own
  // variant and color, so the same Button is fine dropped into any ButtonGroup (there, it gives way, below)
  if (hasRazorSense && !isInsideButtonGroup && (variant !== 'primary' || color !== 'neutral')) {
    throwBladeError({
      moduleName: 'BaseButton',
      message: `hoverEffect="razorsense" can only be used with variant "primary" and color "neutral" but received "${variant}" and "${color}"`,
    });
  }
  // (Ray's text wash is made for the default secondary's ink: on another color it would tint the label wrongly; the PR review)
  if (hasRay && !isInsideButtonGroup && (variant !== 'secondary' || color !== 'primary')) {
    throwBladeError({
      moduleName: 'BaseButton',
      message: `hoverEffect="${hoverEffect}" can only be used with variant "secondary" and color "primary" but received "${variant}" and "${color}"`,
    });
  }
  const isFullWidthButton = buttonGroupProps.isFullWidth ?? isFullWidth;
  // RazorSense plays over the neutral primary, sized to its content: not inside a ButtonGroup (it has no neutral color) or on a
  // full-width button, which keep their own hover
  const isRazorSenseHover =
    hasRazorSense &&
    variant === 'primary' &&
    color === 'neutral' &&
    !isInsideButtonGroup &&
    !isFullWidthButton;
  // Ray needs a labelled button that can widen to the right: not a full-width one, one in a ButtonGroup, or an icon-only one
  const canWidenForRay =
    !isInsideButtonGroup && !isFullWidthButton && Boolean(childrenString?.trim());
  // (on the default secondary only, as RazorSense's checks its own: in production, where a wrong color doesn't throw, the
  // button keeps its own hover rather than a wash made for another ink)
  const isRayHover = hasRay && variant === 'secondary' && color === 'primary' && canWidenForRay;
  const resolvedSize = buttonGroupProps.size ?? size;
  // its hover is RazorSense only while that's running (reduced motion, no WebGL2, a failed load, a lost GPU: the button's own)
  const [isRazorSenseLive, setIsRazorSenseLive] = React.useState(false);
  const isRazorSenseLiveHover = isRazorSenseHover && isRazorSenseLive;
  // where it sits rather than how it's set (a ButtonGroup, full width, icon-only), the effect gives way and the button keeps its
  // own hover: said once per change, in development
  const isRazorSenseGivingWay = hasRazorSense && !isRazorSenseHover;
  const isRayGivingWay = hasRay && !isRayHover;
  React.useEffect(() => {
    if (!__DEV__) return;
    if (isRazorSenseGivingWay) {
      logger({
        type: 'warn',
        moduleName: 'Button',
        message: isInsideButtonGroup
          ? `hoverEffect="razorsense" isn't supported inside a ButtonGroup (it has no neutral color); the button keeps its own hover.`
          : 'hoverEffect="razorsense" is for a button sized to its content, not a full-width one; the button keeps its own hover.',
      });
    }
    if (isRayGivingWay) {
      logger({
        type: 'warn',
        moduleName: 'Button',
        message: `hoverEffect="${hoverEffect}" needs a labelled secondary button that can widen (not in a ButtonGroup, not full width, not icon-only); this one keeps its own hover.`,
      });
    }
  }, [isRazorSenseGivingWay, isRayGivingWay, isInsideButtonGroup, hoverEffect]);

  if (__DEV__) {
    if (!Icon && !childrenString?.trim()) {
      throwBladeError({
        message: 'At least one of icon or text is required to render a button.',
        moduleName: 'BaseButton',
      });
    }
  }

  const prevLoading = usePrevious(isLoading);

  React.useEffect(() => {
    if (isLoading) announce('Started loading');

    if (!isLoading && prevLoading) announce('Stopped loading');
  }, [isLoading, prevLoading]);

  // Keep ButtonGroup press index in sync so border-collapse / z-index can
  // reveal this button's highlighted right edge while pressed (RN only).
  // useLayoutEffect ensures the z-index update happens before paint, keeping
  // it in sync with Reanimated's UI-thread press state change.
  React.useLayoutEffect(() => {
    if (typeof buttonGroupProps.buttonIndex !== 'number') return;
    const { buttonIndex, setPressedButtonIndex } = buttonGroupProps;
    if (isPressed) {
      setPressedButtonIndex?.(buttonIndex);
    } else {
      // Only clear if this button still owns the pressed index — otherwise a
      // multi-touch release on A would wipe B's press state.
      setPressedButtonIndex?.((prev) => (prev === buttonIndex ? null : prev));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPressed, buttonGroupProps.buttonIndex]);

  const {
    defaultBackgroundColor,
    defaultBoxShadow,
    minHeight,
    height,
    width,
    buttonPaddingTop,
    buttonPaddingBottom,
    buttonPaddingLeft,
    buttonPaddingRight,
    focusBoxShadow,
    focusBackgroundColor,
    focusRingColor,
    fontSize,
    hoverBoxShadow,
    hoverBackgroundColor,
    hoverIconColor,
    iconColor,
    iconSize,
    loaderSize,
    lineHeight,
    text,
    textColor,
    borderRadius,
    motionDuration,
    motionEasing,
    shadowHighlightColor,
    shadowHighlightHeight,
    shadowBottomColor,
    shadowBottomHeight,
    shadowBorderColor,
    focusShadowBorderColor,
    shadowRingWidth,
    isShadowGradientVisible,
  } = getProps({
    buttonTypographyTokens: buttonTypography,
    childrenString,
    isDisabled: disabled,
    size: buttonGroupProps.size ?? size,
    variant: buttonGroupProps.variant ?? variant,
    theme,
    color: buttonGroupProps.color ?? color,
    hasIcon: Boolean(Icon),
    _borderRadius,
    _iconSize,
  });

  const renderElement = React.useMemo(() => getRenderElement(href), [href]);
  const defaultRole = isLink ? 'link' : 'button';

  // On web, ButtonGroup flattens the child buttons' border radius via CSS child
  // selectors and rounds only the outer edges using the group container's
  // `overflow: hidden` + `borderRadius`. React Native has no CSS cascade, so we
  // flatten each button's border radius to 0 here and let the group container do
  // the outer rounding — otherwise the inner (middle) buttons show rounded corners.
  // An explicit `isInsideButtonGroup` flag set by ButtonGroupContext signals we're
  // inside a group; this avoids relying on the presence of `variant` in the
  // default context.
  const isInsideRNButtonGroup = isReactNative() && Boolean(buttonGroupProps.isInsideButtonGroup);

  // buttonBorderRadiusValue flattens the base borderRadius to 0 for all buttons
  // in a group. buttonBorderRadii provides per-corner rounding for the outer
  // edges of the first/last buttons. Both are needed: the base value ensures the
  // Pressable itself is square, while borderRadii rounds only the outer corners
  // via per-corner style overrides (and feeds the SVG border overlay).
  const buttonBorderRadiusValue = isInsideRNButtonGroup ? makeBorderSize(0) : borderRadius;

  // The group container clips with `overflow: hidden` + `borderRadius`. Since the
  // buttons are square (radius 0), the native border overlay (drawn as a square
  // ring) gets clipped at the group's rounded outer corners. To match web, round
  // only the outer corners of the first/last buttons (both the background and the
  // border overlay) so the ring follows the rounded corner instead of being cut.
  const groupCornerRadius = isInsideRNButtonGroup
    ? theme.border.radius[buttonBorderRadius[buttonGroupProps.size ?? size]]
    : 0;
  const isFirstInGroup = Boolean(buttonGroupProps.isFirstInButtonGroup);
  const isLastInGroup = Boolean(buttonGroupProps.isLastInButtonGroup);
  const buttonBorderRadii = isInsideRNButtonGroup
    ? {
        topLeft: isFirstInGroup ? groupCornerRadius : 0,
        bottomLeft: isFirstInGroup ? groupCornerRadius : 0,
        topRight: isLastInGroup ? groupCornerRadius : 0,
        bottomRight: isLastInGroup ? groupCornerRadius : 0,
      }
    : undefined;

  // ButtonGroup computes isGroupBorderCollapsed based on its variant and passes it
  // through context, so BaseButton doesn't need to inspect the variant string.
  const isGroupBorderCollapsed =
    isInsideRNButtonGroup && !isFirstInGroup && Boolean(buttonGroupProps.isGroupBorderCollapsed);

  // Match web ButtonGroup: only the first child keeps the radial glow
  // (`backgroundImage: none` on `:not(:first-child)`). On native the white
  // top/left "glassy" edge also comes from the inset highlight stroke mapped
  // from box-shadow — suppress that on non-first buttons too so junctions
  // don't show a white left edge on Share/Download.
  const isNonFirstInButtonGroup = isInsideRNButtonGroup && !isFirstInGroup;
  const showShadowGradient = Boolean(isShadowGradientVisible) && !isNonFirstInButtonGroup;
  const effectiveShadowHighlightColor = isNonFirstInButtonGroup ? undefined : shadowHighlightColor;

  // Web ButtonGroup sets `flex: 1` on children when isFullWidth. On native,
  // isFullWidth alone applies `width: 100%`, which overflows in a row — use
  // flex instead so siblings share space equally.
  const isInsideFullWidthButtonGroup =
    isInsideRNButtonGroup && Boolean(buttonGroupProps.isFullWidth ?? isFullWidth);

  const handlePointerPressedIn = React.useCallback(() => {
    if (disabled) return;
    setIsPressed(true);
  }, [disabled]);

  const handlePointerPressedOut = React.useCallback(() => {
    if (disabled) return;
    setIsPressed(false);
  }, [disabled]);

  const handleKeyboardPressedIn = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (disabled) return;
      if (e.key === ' ' || e.key === 'Enter') {
        setIsPressed(true);
      }
    },
    [disabled],
  );

  const handleKeyboardPressedOut = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (disabled) return;
      if (e.key === ' ' || e.key === 'Enter') {
        setIsPressed(false);
      }
    },
    [disabled],
  );

  return (
    <StyledBaseButton
      ref={ref as any}
      id={id}
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment, @typescript-eslint/prefer-ts-expect-error
      // @ts-ignore: On React Native it will always be undefined but TS doesn't understand that
      as={renderElement}
      href={href}
      target={target}
      rel={rel}
      accessibilityProps={{
        ...makeAccessible({
          ...accessibilityProps,
          role: accessibilityProps?.role ?? defaultRole,
        }),
      }}
      variant={buttonGroupProps.variant ?? variant}
      color={buttonGroupProps.color ?? color}
      size={buttonGroupProps.size ?? size}
      isLoading={isLoading}
      disabled={disabled}
      minHeight={minHeight}
      buttonPaddingTop={buttonPaddingTop}
      buttonPaddingBottom={buttonPaddingBottom}
      buttonPaddingLeft={buttonPaddingLeft}
      buttonPaddingRight={buttonPaddingRight}
      defaultBackgroundColor={defaultBackgroundColor}
      defaultBoxShadow={defaultBoxShadow}
      focusBoxShadow={focusBoxShadow}
      focusRingColor={focusRingColor}
      // with RazorSense the hover is RazorSense over the button as it is: flow 9 keeps the black / white surface under it, hovered,
      // pressed or keyboard-focused (`:active` takes the focus surface; the press scale is its feedback). Its insets are already
      // the same in every state.
      focusBackgroundColor={isRazorSenseLiveHover ? defaultBackgroundColor : focusBackgroundColor}
      hoverBoxShadow={hoverBoxShadow}
      hoverBackgroundColor={isRazorSenseLiveHover ? defaultBackgroundColor : hoverBackgroundColor}
      isFullWidth={buttonGroupProps.isFullWidth ?? isFullWidth}
      onClick={onClick}
      onBlur={onBlur}
      onFocus={onFocus}
      onMouseLeave={onMouseLeave}
      onMouseMove={onMouseMove}
      tabIndex={tabIndex}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
      // Setting type for web fails it on native typecheck and vice versa
      onKeyDown={(event: any) => {
        handleKeyboardPressedIn(event);
        onKeyDown?.(event);
      }}
      onTouchStart={(event: React.TouchEvent) => {
        handlePointerPressedIn();
        onTouchStart?.(event);
      }}
      onTouchEnd={(event: React.TouchEvent) => {
        handlePointerPressedOut();
        onTouchEnd?.(event);
      }}
      type={type}
      borderRadius={buttonBorderRadiusValue}
      {...(buttonBorderRadii ? { borderRadii: buttonBorderRadii } : {})}
      {...(isGroupBorderCollapsed ? { isGroupBorderCollapsed } : {})}
      {...(isNonFirstInButtonGroup ? { isInsetShadowSidesFlattened: true } : {})}
      {...(isInsideFullWidthButtonGroup ? { isInsideFullWidthButtonGroup: true } : {})}
      motionDuration={motionDuration}
      motionEasing={motionEasing}
      height={height}
      width={width}
      isPressed={isPressed}
      hoverIconColor={
        isDisabled
          ? getIn(theme.colors, iconColor as DotNotationToken<Theme['colors']>)
          : hoverIconColor
      }
      onMouseDown={(event: React.MouseEvent) => {
        handlePointerPressedIn();
        onMouseDown?.(event);
      }}
      onMouseUp={handlePointerPressedOut}
      {...(!isReactNative()
        ? { onMouseOut: handlePointerPressedOut, onKeyUp: handleKeyboardPressedOut }
        : {})}
      shadowHighlightColor={effectiveShadowHighlightColor}
      shadowHighlightHeight={isNonFirstInButtonGroup ? undefined : shadowHighlightHeight}
      shadowBottomColor={shadowBottomColor}
      shadowBottomHeight={shadowBottomHeight}
      shadowBorderColor={shadowBorderColor}
      focusShadowBorderColor={focusShadowBorderColor}
      shadowRingWidth={shadowRingWidth}
      isShadowGradientVisible={showShadowGradient}
      {...metaAttribute({ name: MetaConstants.Button, testID })}
      {...getStyledProps(rest)}
      {...makeAnalyticsAttribute(rest)}
    >
      {isRazorSenseHover ? (
        <ButtonRazorSense isEnabled={isHoverEffectEnabled} onLiveChange={setIsRazorSenseLive} />
      ) : null}
      {isRayHover ? (
        <ButtonRay
          isEnabled={isHoverEffectEnabled}
          variant={rayVariant ?? 'investigate'}
          size={resolvedSize}
        />
      ) : null}
      <AnimatedButtonContent
        motionDuration={motionDuration}
        motionEasing={motionEasing}
        isPressed={isPressed}
        {...(isRazorSenseHover || isRayHover ? { position: 'relative', zIndex: 1 } : {})}
      >
        {isLoading ? (
          <BaseBox
            display="flex"
            justifyContent="center"
            alignItems="center"
            position="absolute"
            top="0px"
            left="0px"
            bottom="0px"
            right="0px"
            zIndex={1}
          >
            {/*
              No `accessibilityLabel`: the button is disabled while loading and the
              `announce` calls above already report start/stop, so labelling the
              loader too would double up the screen reader output.
            */}
            <DotLoader
              color={getLoaderColorToken(_spinnerColor ?? getLoaderColor({ variant, color }))}
              size={loaderSize}
            />
          </BaseBox>
        ) : null}
        <ButtonContent
          display="flex"
          flexDirection="row"
          alignItems="center"
          justifyContent="center"
          flex={1}
          isHidden={isLoading}
          zIndex={1}
        >
          {Icon && iconPosition == 'left' ? (
            <BaseBox display="flex" justifyContent="center" alignItems="center">
              <Icon size={iconSize} color={iconColor} />
            </BaseBox>
          ) : null}
          {text ? (
            isChildrenComponent ? (
              children
            ) : (
              <BaseText
                marginX="spacing.2"
                lineHeight={lineHeight}
                fontSize={fontSize}
                // figma and web have different font-smoothing properties
                // which causes web version of button text to look much bolder
                // than figma version. To fix this we are changing font-weight from 600 to 500
                // https://forum.figma.com/t/why-does-a-font-weight-in-figma-seem-lighter-than-the-same-weight-in-the-browser/2207
                fontWeight="medium"
                textAlign="center"
                color={textColor}
              >
                {text}
              </BaseText>
            )
          ) : null}
          {Icon && iconPosition == 'right' ? (
            <BaseBox display="flex" justifyContent="center" alignItems="center">
              <Icon size={iconSize} color={iconColor} />
            </BaseBox>
          ) : null}
        </ButtonContent>
      </AnimatedButtonContent>
    </StyledBaseButton>
  );
};

const BaseButton = assignWithoutSideEffects(React.forwardRef(_BaseButton), {
  displayName: 'BaseButton',
});

export default BaseButton;
