/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import type { ReactNode } from 'react';
import styled from 'styled-components';
import { StyledBaseInput } from './StyledBaseInput';
import { BaseInputVisuals } from './BaseInputVisuals';
import { BaseInputWrapper } from './BaseInputWrapper';
import { BaseInputTagSlot } from './BaseInputTagSlot';
import type { InputWrapperRef } from './types';
import {
  baseInputBorderBackgroundMotion,
  baseInputBorderRadius,
  formHintLeftLabelMarginLeft,
} from './baseInputTokens';
import type {
  FormInputLabelProps,
  FormInputValidationProps,
  FormInputHandleOnEvent,
  FormInputOnEvent,
  FormHintProps,
} from '~components/Form';
import { AnimatedFormHint, FormHint, FormLabel } from '~components/Form';
import type { IconComponent } from '~components/Icons';
import BaseBox from '~components/Box/BaseBox';
import { getStyledProps } from '~components/Box/styledProps';
import type { StyledPropsBlade } from '~components/Box/styledProps';
import {
  castWebType,
  getPlatformType,
  isReactNative,
  makeBorderSize,
  makeMotionTime,
  useBreakpoint,
} from '~utils';
import type { Platform } from '~utils';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { useFormId } from '~components/Form/useFormId';
import { useTheme } from '~components/BladeProvider';
import useInteraction from '~utils/useInteraction';
import type { ActionStates } from '~utils/useInteraction';
import type {
  FormInputHandleOnClickEvent,
  FormInputHandleOnKeyDownEvent,
} from '~components/Form/FormTypes';
import type {
  BladeElementRef,
  ContainerElementType,
  DataAnalyticsAttribute,
  TestID,
} from '~utils/types';
import { makeSize } from '~utils/makeSize';
import type { AriaAttributes } from '~utils/makeAccessible';
import { makeAccessible } from '~utils/makeAccessible';
import { throwBladeError, logger } from '~utils/logger';
import { announce } from '~components/LiveAnnouncer/LiveAnnouncer';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import type { LinkProps } from '~components/Link';
import { getFocusRingStyles } from '~utils/getFocusRingStyles';
import getIn from '~utils/lodashButBetter/get';
import { useMergeRefs } from '~utils/useMergeRefs';
import type { MotionMetaProp } from '~components/BaseMotion';
import { getInnerMotionRef, getOuterMotionRef } from '~utils/getMotionRefs';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import type { Elevation } from '~tokens/global';
import { useInputGroupContext } from '~components/InputGroup/InputGroupContext';
import { useCounterInputContext } from '~components/CounterInput/CounterInputContext';

type CommonAutoCompleteSuggestionTypes =
  | 'none'
  | 'name'
  | 'email'
  | 'username'
  | 'password'
  | 'newPassword'
  | 'oneTimeCode'
  | 'telephone'
  | 'postalCode'
  | 'countryName'
  | 'creditCardNumber'
  | 'creditCardCSC'
  | 'creditCardExpiry'
  | 'creditCardExpiryMonth'
  | 'creditCardExpiryYear';

type WebAutoCompleteSuggestionType = CommonAutoCompleteSuggestionTypes | 'on';

type BaseInputCommonProps = FormInputLabelProps &
  DataAnalyticsAttribute &
  FormInputValidationProps & {
    /**
     * Determines if it needs to be rendered as input, textarea or button
     */
    as?: 'input' | 'textarea' | 'button' | 'div';
    /**
     * ID that will be used for accessibility
     */
    id: string;
    /**
     * Placeholder text to be displayed inside the input field
     */
    placeholder?: string;
    /**
     * Type of Input Field to be rendered.
     *
     * @default text
     */
    type?: 'text' | 'telephone' | 'email' | 'url' | 'number' | 'search' | 'password';
    /**
     * Used to set the default value of input field when it's uncontrolled
     */
    defaultValue?: string;
    /**
     * The name of the input field.
     *
     * Useful in form submissions
     */
    name?: string;
    /**
     * The callback function to be invoked when the input field gets focus
     */
    onFocus?: FormInputOnEvent;
    /**
     * The callback function to be invoked when the value of the input field changes
     */
    onChange?: FormInputOnEvent;
    /**
     * The callback function to be invoked when input is clicked
     */
    onClick?: FormInputOnEvent;
    /**
     * The callback function to be invoked when the value of the input field has any input
     */
    onInput?: FormInputOnEvent;
    /**
     * The callback function to be invoked whenever there is a keyDown event
     */
    onKeyDown?: FormInputHandleOnKeyDownEvent;
    /**
     * The callback function to be invoked when content is pasted into the input
     */
    onPaste?: React.ClipboardEventHandler<HTMLInputElement>;
    /**
     * The callback function to be invoked when the the input field loses focus
     *
     * For React Native this will call `onEndEditing` event since we want to get the last value of the input field
     */
    onBlur?: FormInputOnEvent;
    /**
     * Ignores the blur event animation (Used in Select to ignore blur animation when item in option is clicked)
     */
    shouldIgnoreBlurAnimation?: boolean;
    /**
     * sets boolean that ignores the blur animations on baseinput
     */
    setShouldIgnoreBlurAnimation?: (shouldIgnoreBlurAnimation: boolean) => void;
    /**
     * Used to turn the input field to controlled so user can control the value
     */
    value?: string;
    /**
     * Used to disable the input field
     */
    isDisabled?: boolean;
    /**
     * If true, the input is marked as required, and `required` attribute will be added
     */
    isRequired?: boolean;
    /**
     * Icon to be shown at the start of the input field
     */
    leadingIcon?: IconComponent;
    /**
     * Prefix symbol to be displayed at the beginning of the input field. If leadingIcon is provided it'll be placed after it
     */
    prefix?: string;
    /**
     * Element to be rendered before suffix. This is decided by the component which is extending BaseInput
     *
     * eg: consumers can render a loader or they could render a clear button
     */
    trailingInteractionElement?: ReactNode;
    /**
     * Callback to be invoked when the TrailingInteractionElement is clicked
     */
    onTrailingInteractionElementClick?: () => void;
    /**
     * Element to be rendered before prefix. This is decided by the component which is extending BaseInput
     *
     * eg: consumers can render a country selector or button
     */
    leadingInteractionElement?: ReactNode;
    /**
     * Leading DropDown to be rendered at Prefix slot
     */
    leadingDropDown?: ReactNode;
    /**
     * Trailing DropDown to be rendered at Suffix slot
     */
    trailingDropDown?: ReactNode;
    /**
     * Suffix symbol to be displayed at the end of the input field. If trailingIcon is provided it'll be placed before it
     */
    suffix?: string;
    /**
     * Icon to be displayed at the end of the input field
     */
    trailingIcon?: IconComponent;
    /**
     * Displays the character counter under the input field
     */
    maxCharacters?: number;
    /**
     * alignment of the text inside input field
     */
    textAlign?: 'left' | 'center' | 'right';
    /**
     * If true, focuses the input field on load
     *
     * **Note:**
     * Automatically focusing a form control can confuse visually-impaired people using screen-reading technology and people with cognitive impairments.
     * When autofocus is assigned, screen-readers "teleport" their user to the form control without warning them beforehand.
     */
    autoFocus?: boolean;
    /**
     * Hints the platform to display an appropriate virtual keyboard
     *
     * **Native:** Passes as is the `keyboardType` attribute
     *
     * **Web:** Passes the value to the `inputMode` attribute
     */
    keyboardType?: 'text' | 'search' | 'telephone' | 'email' | 'url' | 'decimal';
    /**
     * determines what return key to show on the keyboard of mobile devices/virtual keyboard
     * **Note**: Few values are platform dependent and might not render on all the platforms
     *
     * `default` is only available on native. it'll be mapped to `enter` for web
     * `previous` is only available on native android
     */
    keyboardReturnKeyType?: 'default' | 'go' | 'done' | 'next' | 'previous' | 'search' | 'send';
    /**
     * Element to be rendered on the trailing slot of input field label
     */
    trailingHeaderSlot?: (value?: string) => ReactNode;
    /**
     * Element to be rendered on the trailing slot of input field footer
     */
    trailingFooterSlot?: (value?: string) => ReactNode;
    /**
     * Sets the textarea's number of lines
     */
    numberOfLines?: 1 | 2 | 3 | 4 | 5;
    /**
     * When set on React Native textareas, grows the input height with content
     * up to this maximum (in px). Uses `numberOfLines` as the minimum height.
     *
     * **Note (Web):** No effect. Web textareas grow via DOM `scrollHeight` instead.
     */
    autoGrowMaxHeight?: number;
    /**
     * @internal Minimum height (in px) of a React Native auto-growing textarea, used with
     * `autoGrowMaxHeight`. Defaults to the input height times `numberOfLines`. ChatInput's
     * `size="small"` sets it so a single row with its padding does not start short.
     *
     * **Note (Web):** No effect.
     */
    autoGrowMinHeight?: number;
    /**
     * Sets the accessibility label for the input
     */
    accessibilityLabel?: string;
    /**
     * Sets the id of the label
     *
     * (Useful when assigning one label to multiple elements using aria-labelledby)
     */
    labelId?: string;
    /**
     * Can be used in select to set the id of the active descendant from the listbox
     */
    activeDescendant?: string;
    /**
     * Hides the label text
     */
    hideLabelText?: boolean;
    /**
     * Hides the form hint text
     */
    hideFormHint?: boolean;
    /**
     * Makes `helpText` contextual instead of persistent — it stays hidden at rest
     * and eases in only while the input is focused, easing back out on blur.
     *
     * `errorText` and `successText` are unaffected and always remain visible, since
     * validation feedback must not depend on focus.
     *
     * When `false`, help text renders exactly as it does today — always visible,
     * with no transition.
     *
     * Known limits:
     * - A disabled input cannot take focus, so its help text is never revealed.
     * - With `maxCharacters` the character counter keeps the footer row visible at rest.
     * - `SearchInput` with a `Dropdown` paints the open dropdown over the revealed help text.
     *
     * @default false
     */
    showHelpTextOnFocus?: boolean;
    /**
     * componentName prop sets the data-blade-component attribute name
     * for internal metric collection purposes
     */
    componentName?: string;
    /**
     * whether the input has a popup
     */
    hasPopup?: AriaAttributes['hasPopup'];
    /**
     * id of the popup
     */
    popupId?: string;
    /**
     * true if popup is in expanded state
     */
    isPopupExpanded?: boolean;
    /**
     * @internal Forces the input's visual interaction state (border color + focus ring)
     * regardless of the real focus/hover events tracked internally.
     *
     * Used by press-to-open triggers that render as a `button` (e.g. DatePicker on native)
     * and therefore never receive DOM/RN focus, but should still look "active"
     * (blue border + focus ring) while their popup is open. When omitted, the input falls
     * back to its own internally tracked interaction state.
     */
    activeInteraction?: ActionStates;
    /**
     * @internal Ids of more elements that describe the input, added to its `aria-describedby`
     * after the help, error or success text. Used by DatePicker's compact display for the date
     * shown beside the preset label.
     */
    additionalDescribedById?: string;
    /**
     * @internal Tighter spacing around the leading interaction element, used by
     * PhoneNumberInput for its country selector:
     * - even gap between the field edge and the leading element on all sides
     * - prefix or leading icon 2px after the leading element
     * - input text 4px after a prefix or leading icon, or 2px after the leading
     *   element when there's neither
     */
    hasCompactLeadingSpacing?: boolean;
    /**
     * @internal Vertical alignment of the leading and trailing visuals in the input row.
     * `bottom` keeps them on the last row while a textarea grows, used by ChatInput's
     * `size="small"` for its inline upload and submit buttons.
     * @default 'center'
     */
    visualsAlignment?: 'center' | 'bottom';
    setInputWrapperRef?: (node: ContainerElementType) => void;
    /**
     * sets the autocapitalize behavior for the input
     */
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
    /**
     * Decides whether the keyboard or browser can autocorrect the text as the user types.
     *
     * Leaves the platform's default behavior in place when not set.
     */
    autoCorrect?: boolean;
    /**
     * Decides whether the text is checked for spelling mistakes.
     *
     * Leaves the platform's default behavior in place when not set.
     */
    spellCheck?: boolean;

    /**
     * constraints the height of input to given number rows
     *
     * When set to expandable, input takes 1 row in the begining and expands to take 3 when active
     *
     * @default 'single'
     */
    maxTagRows?: 'single' | 'multiple' | 'expandable';

    /**
     * A slot for adding tags to input
     */
    tags?: React.ReactElement[] | null;

    /**
     * Disables stripping of tags and shows all tags
     */
    showAllTags?: boolean;

    /**
     * State variable of active tag index
     */
    activeTagIndex?: number;

    /**
     * Is this input SelectInput or AutoComplete
     */
    isDropdownTrigger?: boolean;

    /**
     * Is the label expected to be rendered inside input?
     * Used in AutoComplete and Select when label can't exist outside
     *
     */
    isLabelInsideInput?: boolean;

    /**
     * State setter for active tag index
     */
    setActiveTagIndex?: (activeTagIndex: number) => void;
    /**
     * Sets the size of the input field
     * @default medium
     */
    size?: 'xsmall' | 'small' | 'medium' | 'large';
    /**
     * Overrides the padding of the input independently of the `size` prop.
     * Accepts CSS values like `"16px"`.
     */
    padding?: string;
    /**
     * @internal Overrides only the left and right padding, on top of `padding`. Accepts CSS
     * values like `"20px"`. Used by ChatInput to start its text further in than its top padding.
     */
    paddingX?: string;
    /**
     * Overrides the border radius of the input independently of the `size` prop.
     * Accepts border radius tokens like `"large"`.
     */
    borderRadius?: 'small' | 'medium' | 'large' | 'xlarge' | '2xlarge';
    /**
     * Sets the elevation (box-shadow) on the input wrapper.
     */
    elevation?: keyof Elevation;
    /**
     * Link button to be rendered at the end of the input field.
     * **Note:** `size` of the Link will be set to the same size as the input field, `isDisabled` will follow Input's `isDisabled`, & `variant` will be set to `button`.
     * Example:
     * ```tsx
     * trailingButton={<Link onClick={handleClick}>Apply</Link>}
     * ```
     */
    trailingButton?: React.ReactElement<LinkProps>;
    /**
     * Whether to use Text or Heading component for Input text
     * @default text
     **/
    valueComponentType?: 'text' | 'heading';
    /**
     * Whether to render the input as a table cell
     * @default true
     **/
    isTableInputCell?: boolean;
    /**
     * Hides the form hints and shows them as tooltip of trailing
     */
    showHintsAsTooltip?: boolean;

    role?: AriaAttributes['role'];

    /**
     * Tab Index of the input field
     *
     * @default undefined
     */
    tabIndex?: number;
    /**
     * Slot to be rendered adjacent to the value
     */
    valueSuffix?: React.ReactNode;
    children?: ReactNode;
    /**
     * Overrides the caret (text cursor) color of the input.
     */
    caretColor?:
      | 'surface.icon.onSea.onSubtle'
      | 'interactive.text.primary.normal'
      | 'interactive.border.primary.default';
    /**
     * @internal How the input shows focus.
     * - `ring`: the thick focus border and the focus ring every input uses.
     * - `border`: the thick primary focus border without the focus ring. Used by ChatInput.
     * @default 'ring'
     */
    focusIndicator?: 'ring' | 'border';
    /**
     * @internal How the input shows hover on web.
     * - `border`: the whole border darkens.
     * - `none`: the border stays as it is, for inputs that draw their own hover. Used by
     *   ChatInput, whose border lights up only near the pointer.
     * @default 'border'
     */
    hoverIndicator?: 'border' | 'none';
    /**
     * @internal Border colour at rest, instead of `interactive.border.gray.default`. Hover, focus,
     * disabled and error keep their own colours. Used by ChatInput for its lighter, see-through
     * border.
     */
    restBorderColor?: 'surface.border.gray.muted';
    /**
     * Content rendered inside the input wrapper, above the input row.
     * Used by ChatInput for file previews.
     */
    topContent?: React.ReactNode;
    /**
     * Content rendered inside the input wrapper, below the input row.
     * Used by ChatInput for the action bar.
     */
    bottomContent?: React.ReactNode;
    /**
     * Overlay content rendered inside the input row wrapper with position relative.
     * Used by ChatInput for ghost suggestions.
     */
    inputRowOverlay?: React.ReactNode;
  } & TestID &
  Platform.Select<{
    native: {
      /**
       * The callback function to be invoked when the value of the input field is submitted.
       */
      onSubmit?: FormInputOnEvent;
      /**
       * determines what autoComplete suggestion type to show
       *
       * Internally it'll render platform specific attributes:
       *
       * - web: `autocomplete`
       * - iOS: `textContentType`
       * - android: `autoComplete`
       *
       */
      autoCompleteSuggestionType?: CommonAutoCompleteSuggestionTypes;
    };
    web: {
      /**
       * This is a react-native only prop and has no effect on web.
       */
      onSubmit?: undefined;
      /**
       * determines what autoComplete suggestion type to show
       *
       * Internally it'll render platform specific attributes:
       *
       * - web: `autocomplete`
       * - iOS: `textContentType`
       * - android: `autoComplete`
       *
       */
      autoCompleteSuggestionType?: WebAutoCompleteSuggestionType;
    };
  }> &
  StyledPropsBlade &
  MotionMetaProp;

/*
  Mandatory accessibilityLabel prop when label is not provided
*/
type BaseInputPropsWithA11yLabel = {
  /**
   * Label to be shown for the input field
   */
  label?: undefined;
  /**
   * Accessibility label for the input
   */
  accessibilityLabel: string;
};

/*
  Optional accessibilityLabel prop when label is provided
*/
type BaseInputPropsWithLabel = {
  /**
   * Label to be shown for the input field
   */
  label: string;
  /**
   * Accessibility label for the input
   */
  accessibilityLabel?: string;
};

export type BaseInputProps = (BaseInputPropsWithA11yLabel | BaseInputPropsWithLabel) &
  BaseInputCommonProps;

const autoCompleteSuggestionTypeValues = [
  'none',
  'on',
  'name',
  'email',
  'username',
  'password',
  'newPassword',
  'oneTimeCode',
  'telephone',
  'postalCode',
  'countryName',
  'creditCardNumber',
  'creditCardCSC',
  'creditCardExpiry',
  'creditCardExpiryMonth',
  'creditCardExpiryYear',
];

type OnInputKeydownTagHandlerType = (key: string | undefined) => void;
const useTags = (
  tags: BaseInputProps['tags'],
  activeTagIndex: number,
  setActiveTagIndex?: (activeTagIndex: number) => void,
): {
  onInputKeydownTagHandler: OnInputKeydownTagHandlerType;
  visibleTagsCountRef: React.MutableRefObject<number>;
} => {
  const visibleTagsCountRef = React.useRef<number>(0);

  React.useEffect(() => {
    if (tags && activeTagIndex >= 0 && activeTagIndex < tags.length) {
      const tagTitle = tags[activeTagIndex]?.props?.children;
      if (tagTitle) {
        announce(`Close ${tagTitle} Tag`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTagIndex, tags?.length]);

  const onTagLeft = (): void => {
    if (activeTagIndex < 0) {
      setActiveTagIndex?.(visibleTagsCountRef.current - 1);
    }

    if (activeTagIndex > 0) {
      setActiveTagIndex?.(activeTagIndex - 1);
    }
  };

  const onTagRight = (): void => {
    if (activeTagIndex < visibleTagsCountRef.current - 1) {
      setActiveTagIndex?.(activeTagIndex + 1);
    }
  };

  const onTagRemove = (): void => {
    if (activeTagIndex >= 0 && activeTagIndex < visibleTagsCountRef.current && tags) {
      tags[activeTagIndex].props.onDismiss({ tagIndex: activeTagIndex });
    }
  };

  const onInputKeydownTagHandler: OnInputKeydownTagHandlerType = (key) => {
    if (tags && tags.length > 0) {
      if (key === 'ArrowRight') {
        onTagRight();
      }

      if (key === 'ArrowLeft') {
        onTagLeft();
      }

      if (key === 'Backspace') {
        onTagRemove();
      }
    }
  };

  return {
    onInputKeydownTagHandler,
    visibleTagsCountRef,
  };
};

const useInput = ({
  value,
  defaultValue,
  onClick,
  onFocus,
  onChange,
  onBlur,
  onSubmit,
  onInput,
  onKeyDown,
  onInputKeydownTagHandler,
}: Pick<
  BaseInputProps,
  | 'value'
  | 'defaultValue'
  | 'onFocus'
  | 'onChange'
  | 'onBlur'
  | 'onInput'
  | 'onKeyDown'
  | 'onClick'
  | 'onSubmit'
> & {
  onInputKeydownTagHandler: OnInputKeydownTagHandlerType;
}): {
  handleOnFocus: FormInputHandleOnEvent;
  handleOnClick: FormInputHandleOnClickEvent;
  handleOnChange: FormInputHandleOnEvent;
  handleOnBlur: FormInputHandleOnEvent;
  handleOnSubmit: FormInputHandleOnEvent;
  handleOnInput: FormInputHandleOnEvent;
  handleOnKeyDown: FormInputHandleOnKeyDownEvent;
  inputValue?: string;
} => {
  if (__DEV__) {
    if (value && defaultValue) {
      throwBladeError({
        message: `Either 'value' or 'defaultValue' shall be passed. This decides if the input field is controlled or uncontrolled`,
        moduleName: 'Input',
      });
    }
  }

  const [inputValue, setInputValue] = React.useState(defaultValue ?? value);

  const handleOnFocus: FormInputHandleOnEvent = React.useCallback(
    ({ name, value }) => {
      let _value = '';

      if (getPlatformType() === 'react-native' && typeof value === 'string') {
        _value = value;
      } else if (typeof value !== 'string') {
        // Could have just done "getPlatformType() === 'react-native' ? value : value?.target.value" but TS doesn't understands that
        _value = value?.target.value ?? '';
      }

      onFocus?.({
        name,
        value: _value,
      });
    },
    [onFocus],
  );

  const handleOnClick: FormInputHandleOnClickEvent = React.useCallback(
    ({ name, value }) => {
      let _value = '';

      if (getPlatformType() === 'react-native' && typeof value === 'string') {
        _value = value;
      } else if (typeof value !== 'string') {
        // Could have just done "getPlatformType() === 'react-native' ? value : value?.target.value" but TS doesn't understands that
        _value = value?.currentTarget.value ?? '';
      }

      onClick?.({
        name,
        value: _value,
      });
    },
    [onClick],
  );

  const handleOnSubmit: FormInputHandleOnEvent = React.useCallback(
    ({ name, value }) => {
      let _value = '';

      if (getPlatformType() === 'react-native' && typeof value === 'string') {
        _value = value;
      } else if (typeof value !== 'string') {
        // Could have just done "getPlatformType() === 'react-native' ? value : value?.target.value" but TS doesn't understands that
        _value = value?.target.value ?? '';
      }
      if (isReactNative()) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment, @typescript-eslint/prefer-ts-expect-error
        //@ts-ignore need to ignore this since it will throw a TS error for web but not for native
        onSubmit?.({
          name,
          value: _value,
        });
      }
    },
    [onSubmit],
  );

  const handleOnBlur: FormInputHandleOnEvent = React.useCallback(
    ({ name, value }) => {
      let _value = '';
      if (getPlatformType() === 'react-native' && typeof value == 'string') {
        _value = value;
      } else if (typeof value !== 'string') {
        // Could have just done "getPlatformType() === 'react-native' ? value : value?.target.value" but TS doesn't understands that
        _value = value?.target.value ?? '';
      }

      onBlur?.({
        name,
        value: _value,
      });
    },
    [onBlur],
  );

  const handleOnChange: FormInputHandleOnEvent = React.useCallback(
    ({ name, value }) => {
      let _value = '';

      if (getPlatformType() === 'react-native' && typeof value === 'string') {
        _value = value;
      } else if (typeof value !== 'string') {
        // Could have just done "getPlatformType() === 'react-native' ? value : value?.target.value" but TS doesn't understands that
        _value = value?.target.value ?? '';
      }

      onChange?.({
        name,
        value: _value,
      });
      setInputValue(_value);
    },
    [onChange],
  );

  const handleOnInput: FormInputHandleOnEvent = React.useCallback(
    ({ name, value }) => {
      let _value = '';
      if (getPlatformType() === 'react-native' && typeof value == 'string') {
        _value = value;
      } else if (typeof value !== 'string') {
        // Could have just done "getPlatformType() === 'react-native' ? value : value?.target.value" but TS doesn't understands that
        _value = value?.target.value ?? '';
      }

      onInput?.({
        name,
        value: _value,
      });
    },
    [onInput],
  );

  const handleOnKeyDown: FormInputHandleOnKeyDownEvent = React.useCallback(
    ({ name, key, code, event }) => {
      onInputKeydownTagHandler(key);
      onKeyDown?.({
        name,
        key,
        code,
        event,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onKeyDown],
  );

  return {
    handleOnFocus,
    handleOnClick,
    handleOnChange,
    handleOnBlur,
    handleOnSubmit,
    handleOnInput,
    handleOnKeyDown,
    inputValue,
  };
};

export const getHintType = ({
  validationState,
  hasHelpText,
}: {
  validationState: BaseInputProps['validationState'];
  hasHelpText: boolean;
}): FormHintProps['type'] => {
  if (validationState === 'error') {
    return 'error';
  }

  if (validationState === 'success') {
    return 'success';
  }

  if (hasHelpText) {
    return 'help';
  }

  return 'help';
};

const getDescribedByElementId = ({
  validationState,
  hasErrorText,
  hasSuccessText,
  hasHelpText,
  errorTextId,
  successTextId,
  helpTextId,
}: {
  validationState: BaseInputProps['validationState'];
  hasErrorText: boolean;
  hasSuccessText: boolean;
  hasHelpText: boolean;
  errorTextId: string;
  successTextId: string;
  helpTextId: string;
}): string => {
  if (validationState === 'error' && hasErrorText) {
    return errorTextId;
  }

  if (validationState === 'success' && hasSuccessText) {
    return successTextId;
  }

  if (hasHelpText) {
    return helpTextId;
  }

  return '';
};

const FocusRingWrapper = styled(BaseBox)<{
  currentInteraction: ActionStates;
  isTableInputCell: NonNullable<BaseInputProps['isTableInputCell']>;
  className: string;
  $size: NonNullable<BaseInputProps['size']>;
  $borderRadius?: BaseInputProps['borderRadius'];
  $focusIndicator?: BaseInputProps['focusIndicator'];
}>(({ theme, currentInteraction, isTableInputCell, $size, $borderRadius, $focusIndicator }) => ({
  borderRadius: makeBorderSize(
    isTableInputCell
      ? theme.border.radius.none
      : theme.border.radius[$borderRadius ?? baseInputBorderRadius[$size]],
  ),
  width: '100%',
  // `&:focus-within` is a web-only pseudo-selector. On React Native,
  // styled-components/native (css-to-react-native) cannot parse a nested rule and
  // logs "Node of type rule not supported as an inline style" for every rendered
  // input. focus-within has no effect on native, so we omit the nested rule there.
  ...(getPlatformType() === 'react-native'
    ? {}
    : {
        // The ring only shows while the input's own field has focus. Buttons inside the input
        // (clear, show password, country selector, etc.) draw their own focus ring, so showing
        // this one too while they are focused would give two rings at once.
        '&:focus-within':
          !isTableInputCell && $focusIndicator !== 'border' && currentInteraction === 'focus'
            ? {
                ...getFocusRingStyles({
                  theme,
                }),
                transitionDuration: castWebType(
                  makeMotionTime(
                    getIn(
                      theme.motion.duration,
                      baseInputBorderBackgroundMotion[
                        currentInteraction === 'focus' ? 'enter' : 'exit'
                      ].duration,
                    ),
                  ),
                ),
                transitionTimingFunction: castWebType(
                  theme.motion.easing[
                    baseInputBorderBackgroundMotion[
                      currentInteraction === 'focus' ? 'enter' : 'exit'
                    ].easing
                  ],
                ),
              }
            : {},
      }),
}));

const _BaseInput: React.ForwardRefRenderFunction<BladeElementRef, BaseInputProps> = (
  {
    as = 'input',
    label,
    labelPosition = 'top',
    placeholder,
    type = 'text',
    defaultValue,
    tags,
    showAllTags = false,
    activeTagIndex = -1,
    setActiveTagIndex,
    name,
    value,
    onFocus,
    onChange,
    onInput,
    onBlur,
    onSubmit,
    onClick,
    onKeyDown,
    onPaste,
    isDisabled,
    necessityIndicator,
    validationState,
    validationTextPlacement,
    errorText,
    helpText,
    successText,
    isRequired,
    leadingIcon,
    prefix,
    trailingInteractionElement,
    onTrailingInteractionElementClick,
    leadingInteractionElement,
    suffix,
    trailingIcon,
    maxCharacters,
    textAlign,
    autoFocus,
    keyboardReturnKeyType,
    keyboardType,
    autoCompleteSuggestionType,
    trailingHeaderSlot,
    trailingFooterSlot,
    numberOfLines,
    autoGrowMaxHeight,
    autoGrowMinHeight,
    id,
    componentName,
    accessibilityLabel,
    labelId,
    activeDescendant,
    hideLabelText,
    hasCompactLeadingSpacing,
    visualsAlignment = 'center',
    hideFormHint,
    showHelpTextOnFocus = false,
    hasPopup,
    popupId,
    isPopupExpanded,
    activeInteraction,
    additionalDescribedById,
    maxTagRows,
    shouldIgnoreBlurAnimation,
    setShouldIgnoreBlurAnimation,
    autoCapitalize,
    autoCorrect,
    spellCheck,
    setInputWrapperRef,
    testID,
    isDropdownTrigger,
    isLabelInsideInput,
    size = 'medium',
    padding,
    paddingX,
    borderRadius,
    elevation,
    trailingButton,
    valueComponentType = 'text',
    isTableInputCell = false,
    showHintsAsTooltip = false,
    _motionMeta,
    role,
    tabIndex,
    leadingDropDown,
    trailingDropDown,
    labelSuffix,
    labelTrailing,
    valueSuffix,
    children,
    topContent,
    bottomContent,
    inputRowOverlay,
    caretColor,
    focusIndicator,
    hoverIndicator,
    restBorderColor,
    ...rest
  },
  ref,
) => {
  const { theme } = useTheme();
  const inputRef = React.useRef<BladeElementRef>(null);
  const mergedInputRef = useMergeRefs(ref, inputRef);
  const inputWrapperRef: InputWrapperRef = React.useRef(null);
  const { onInputKeydownTagHandler, visibleTagsCountRef } = useTags(
    tags,
    activeTagIndex,
    setActiveTagIndex,
  );
  const [showAllTagsWithAnimation, setShowAllTagsWithAnimation] = React.useState(false);
  const isReactNative = getPlatformType() === 'react-native';
  const defaultRole = hasPopup ? 'combobox' : undefined;

  const inputGroupProps = useInputGroupContext();
  const { isInsideInputGroup } = inputGroupProps;
  const counterInputProps = useCounterInputContext();
  const {
    color,
    disabledTextColor: disabledColor,
    isDisabled: isCounterInputDisabled,
    isLoading: isCounterInputLoading,
    isInsideCounterInput,
  } = counterInputProps;
  const _isDisabled =
    inputGroupProps.isDisabled ?? (isCounterInputDisabled || isCounterInputLoading) ?? isDisabled;
  const _size = inputGroupProps.size ?? size;

  React.useEffect(() => {
    if (showAllTags) {
      setShowAllTagsWithAnimation(true);
    } else if (maxTagRows !== 'expandable') {
      setShowAllTagsWithAnimation(false);
    }
  }, [showAllTags, maxTagRows]);

  const {
    handleOnFocus,
    handleOnChange,
    handleOnClick,
    handleOnBlur,
    handleOnSubmit,
    handleOnInput,
    handleOnKeyDown,
    inputValue,
  } = useInput({
    defaultValue,
    value,
    onFocus,
    onClick,
    onChange,
    onBlur,
    onSubmit,
    onInput,
    onKeyDown,
    onInputKeydownTagHandler,
  });
  const { inputId, helpTextId, errorTextId, successTextId } = useFormId(id);
  const { matchedDeviceType } = useBreakpoint({ breakpoints: theme.breakpoints });
  const isLabelLeftPositioned = labelPosition === 'left' && matchedDeviceType === 'desktop';
  const { currentInteraction, setCurrentInteraction } = useInteraction();
  // `activeInteraction` lets a press-to-open trigger (e.g. DatePicker on native, which
  // renders as a button and never receives real focus) force the "active" visual state
  // — the blue border + focus ring — while its popup is open. The real
  // `currentInteraction` is still handed to the underlying input element so its own
  // event wiring (focus/blur) keeps working; only the border/focus-ring wrappers read
  // this overridden value.
  const visualInteraction = activeInteraction ?? currentInteraction;
  const _isRequired = isRequired || necessityIndicator === 'required';

  const describedByElementId = getDescribedByElementId({
    validationState,
    hasErrorText: Boolean(errorText),
    hasSuccessText: Boolean(successText),
    hasHelpText: Boolean(helpText),
    errorTextId,
    successTextId,
    helpTextId,
  });
  const accessibilityProps = makeAccessible({
    required: Boolean(_isRequired),
    disabled: Boolean(_isDisabled),
    invalid: Boolean(validationState === 'error'),
    describedBy: [describedByElementId, additionalDescribedById].filter(Boolean).join(' '),
    label: accessibilityLabel,
    hasPopup,
    // a text box may not carry aria-expanded, so a textbox with a popup only gets
    // aria-haspopup, aria-controls and aria-activedescendant (ChatInput's slash commands)
    expanded: hasPopup && role !== 'textbox' ? isPopupExpanded : undefined,
    controls: hasPopup ? popupId : undefined,
    role: role ?? defaultRole,
    activeDescendant,
  });

  const isValidationTextInside = validationTextPlacement === 'inside';
  const willRenderHintText =
    Boolean(helpText) ||
    (!isValidationTextInside &&
      ((validationState === 'success' && Boolean(successText)) ||
        (validationState === 'error' && Boolean(errorText))));

  const hintType = getHintType({
    validationState: isValidationTextInside ? 'none' : validationState,
    hasHelpText: Boolean(helpText),
  });
  const footerErrorText = isValidationTextInside ? undefined : errorText;
  const footerSuccessText = isValidationTextInside ? undefined : successText;
  /**
   * Mirrors FormHint's own resolution rather than testing `hintType` alone. A
   * `validationState` of error or success only wins if the matching text was
   * actually supplied — `validationState="error"` with no `errorText` still falls
   * through to help text, and that help text must stay contextual.
   */
  const willShowHelpText =
    !(hintType === 'error' && Boolean(footerErrorText)) &&
    !(hintType === 'success' && Boolean(footerSuccessText)) &&
    Boolean(helpText);
  /**
   * `showHelpTextOnFocus` only ever gates help text. Once validation resolves to
   * error or success the hint is feedback, not guidance, so it renders persistently
   * and untransitioned exactly as it does without the prop.
   */
  const isHelpTextContextual = showHelpTextOnFocus && willShowHelpText;

  if (__DEV__) {
    if (
      autoCompleteSuggestionType &&
      !autoCompleteSuggestionTypeValues.includes(autoCompleteSuggestionType)
    ) {
      throwBladeError({
        message: `Expected autoCompleteSuggestionType to be one of ${autoCompleteSuggestionTypeValues.join(
          ', ',
        )} but received ${autoCompleteSuggestionType}`,
        moduleName: 'Input',
      });
    }

    if (showHintsAsTooltip && isValidationTextInside) {
      logger({
        message:
          'showHintsAsTooltip and validationTextPlacement="inside" should not be used together. validationTextPlacement="inside" will take precedence.',
        moduleName: 'Input',
        type: 'warn',
      });
    }
  }

  const isTextArea = as === 'textarea';
  /**
   * Held in a variable so the contextual branch below can wrap the *same* element
   * rather than duplicating it. When `showHelpTextOnFocus` is off this renders
   * unwrapped, leaving the existing markup byte for byte unchanged.
   */
  const formHint = (
    <FormHint
      type={hintType}
      helpText={helpText}
      errorText={footerErrorText}
      successText={footerSuccessText}
      helpTextId={helpTextId}
      errorTextId={errorTextId}
      successTextId={successTextId}
      size={_size}
    />
  );

  return (
    <BaseBox
      ref={getOuterMotionRef({ _motionMeta, ref })}
      {...metaAttribute({ name: componentName, testID })}
      {...getStyledProps(rest)}
    >
      <BaseBox
        display="flex"
        flexDirection={isLabelLeftPositioned ? 'row' : 'column'}
        justifyContent={isLabelLeftPositioned ? 'center' : undefined}
        alignItems={isLabelLeftPositioned ? 'center' : undefined}
        position="relative"
        width="100%"
      >
        {/* If the input is in an input group, we don't want to render the label */}
        {!hideLabelText && !isLabelInsideInput && label && !isInsideInputGroup && (
          <BaseBox
            display="flex"
            flexDirection={isLabelLeftPositioned ? 'column' : 'row'}
            justifyContent="space-between"
            alignSelf={isTextArea && isLabelLeftPositioned ? 'flex-start' : undefined}
            marginY={isTextArea && isLabelLeftPositioned ? 'spacing.3' : 'spacing.0'}
          >
            <FormLabel
              as="label"
              necessityIndicator={necessityIndicator}
              position={labelPosition}
              id={labelId}
              htmlFor={inputId}
              size={_size}
              labelSuffix={labelSuffix}
              labelTrailing={labelTrailing}
            >
              {label}
            </FormLabel>
            {trailingHeaderSlot?.(value ?? inputValue)}
          </BaseBox>
        )}
        <FocusRingWrapper
          currentInteraction={visualInteraction}
          isTableInputCell={isTableInputCell}
          className="focus-ring-wrapper"
          $size={_size}
          $borderRadius={borderRadius}
          $focusIndicator={focusIndicator}
          elevation={elevation}
        >
          <BaseInputWrapper
            isDropdownTrigger={isDropdownTrigger}
            isTextArea={isTextArea}
            isDisabled={_isDisabled}
            validationState={validationState}
            currentInteraction={visualInteraction}
            isLabelLeftPositioned={isLabelLeftPositioned}
            showAllTags={showAllTags}
            setShowAllTagsWithAnimation={setShowAllTagsWithAnimation}
            ref={(refNode) => {
              if (refNode) {
                setInputWrapperRef?.(refNode);
                inputWrapperRef.current = refNode;
              }
            }}
            maxTagRows={maxTagRows}
            size={_size}
            borderRadius={borderRadius}
            numberOfLines={numberOfLines}
            onClick={(e) => {
              if (!isReactNative) {
                inputRef.current?.focus();
                // If click didn't originate from the input itself (e.g., clicked on
                // leading icon like DatePicker's calendar icon), dispatch a click on
                // the input to trigger its onClick handlers (e.g., floating-ui toggle)
                const inputEl = inputRef.current as HTMLElement | null;
                if (!inputEl?.contains(e.target as Node) && !_isDisabled) {
                  inputEl?.click();
                }
              }
            }}
            isTableInputCell={isTableInputCell}
            focusIndicator={focusIndicator}
            hoverIndicator={hoverIndicator}
            restBorderColor={restBorderColor}
            topContent={topContent}
            bottomContent={bottomContent}
            inputRowOverlay={inputRowOverlay}
          >
            <BaseInputVisuals
              size={_size}
              leadingIcon={leadingIcon}
              prefix={prefix}
              isDisabled={_isDisabled}
              leadingInteractionElement={leadingInteractionElement}
              leadingDropDown={leadingDropDown}
              hasCompactLeadingSpacing={hasCompactLeadingSpacing}
              visualsAlignment={visualsAlignment}
            />
            <BaseInputTagSlot
              renderAs={as}
              tags={tags}
              isDisabled={_isDisabled}
              showAllTags={showAllTagsWithAnimation}
              setFocusOnInput={() => {
                const innerRef = getInnerMotionRef({ _motionMeta, ref });
                if (innerRef && !isReactNative && 'current' in innerRef) {
                  innerRef.current?.focus();
                }
              }}
              labelPrefix={isLabelInsideInput ? label : undefined}
              isDropdownTrigger={isDropdownTrigger}
              visibleTagsCountRef={visibleTagsCountRef}
              handleOnInputClick={(e) => {
                handleOnClick({ name, value: isReactNative ? value : e });
              }}
              setShouldIgnoreBlurAnimation={setShouldIgnoreBlurAnimation}
              maxTagRows={maxTagRows}
              inputWrapperRef={inputWrapperRef}
              size={_size}
              numberOfLines={numberOfLines}
              isTextArea={isTextArea}
            >
              <StyledBaseInput
                as={as}
                id={inputId}
                ref={getInnerMotionRef({ _motionMeta, ref: mergedInputRef as any }) as never}
                name={name}
                type={type}
                defaultValue={defaultValue}
                value={value}
                placeholder={placeholder}
                isDisabled={_isDisabled}
                validationState={validationState}
                isRequired={_isRequired}
                handleOnFocus={handleOnFocus}
                handleOnChange={handleOnChange}
                handleOnBlur={handleOnBlur}
                handleOnSubmit={handleOnSubmit}
                handleOnInput={handleOnInput}
                handleOnKeyDown={handleOnKeyDown}
                onPaste={onPaste}
                handleOnClick={handleOnClick}
                leadingIcon={leadingIcon}
                prefix={prefix}
                trailingInteractionElement={trailingInteractionElement}
                leadingInteractionElement={leadingInteractionElement}
                suffix={suffix}
                valueSuffix={valueSuffix}
                trailingIcon={trailingIcon}
                maxCharacters={maxCharacters}
                textAlign={textAlign}
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus={autoFocus}
                keyboardReturnKeyType={keyboardReturnKeyType}
                keyboardType={keyboardType}
                autoCompleteSuggestionType={autoCompleteSuggestionType}
                accessibilityProps={accessibilityProps}
                currentInteraction={currentInteraction}
                setCurrentInteraction={setCurrentInteraction}
                numberOfLines={numberOfLines}
                // Native-only: do not forward to web StyledBaseInput
                {...(isReactNative && autoGrowMaxHeight
                  ? { autoGrowMaxHeight, autoGrowMinHeight }
                  : null)}
                isTextArea={isTextArea || maxTagRows === 'multiple' || maxTagRows === 'expandable'}
                hasPopup={hasPopup}
                hasTags={!!(tags && tags.length > 0)}
                shouldIgnoreBlurAnimation={shouldIgnoreBlurAnimation}
                autoCapitalize={autoCapitalize}
                autoCorrect={autoCorrect}
                spellCheck={spellCheck}
                isDropdownTrigger={isDropdownTrigger}
                $size={_size}
                $padding={padding}
                $paddingX={paddingX}
                valueComponentType={valueComponentType}
                isTableInputCell={isTableInputCell}
                tabIndex={tabIndex}
                hasLeadingDropdown={Boolean(leadingDropDown)}
                children={children}
                color={color}
                disabledColor={disabledColor}
                isInsideCounterInput={isInsideCounterInput}
                $hasCompactLeadingSpacing={hasCompactLeadingSpacing}
                $caretColor={caretColor}
                {...metaAttribute({ name: MetaConstants.StyledBaseInput })}
                {...makeAnalyticsAttribute(rest)}
              />
            </BaseInputTagSlot>
            <BaseInputVisuals
              trailingInteractionElement={trailingInteractionElement}
              onTrailingInteractionElementClick={onTrailingInteractionElementClick}
              suffix={suffix}
              trailingIcon={trailingIcon}
              isDisabled={_isDisabled}
              validationState={validationState}
              validationTextPlacement={validationTextPlacement}
              trailingButton={trailingButton}
              size={_size}
              errorText={errorText}
              successText={successText}
              showHintsAsTooltip={showHintsAsTooltip}
              trailingDropDown={trailingDropDown}
              errorTextId={errorTextId}
              successTextId={successTextId}
              visualsAlignment={visualsAlignment}
            />
          </BaseInputWrapper>
        </FocusRingWrapper>
      </BaseBox>
      {/* If the input is in an input group, we don't want to render the hint text */}
      {hideFormHint || showHintsAsTooltip || isInsideInputGroup ? null : (
        <BaseBox
          marginLeft={makeSize(
            isLabelLeftPositioned && !hideLabelText ? formHintLeftLabelMarginLeft[_size] : 0,
          )}
        >
          <BaseBox
            display="flex"
            flexDirection="row"
            justifyContent={willRenderHintText ? 'space-between' : 'flex-end'}
          >
            {isHelpTextContextual ? (
              <AnimatedFormHint isVisible={currentInteraction === 'focus'}>
                {formHint}
              </AnimatedFormHint>
            ) : (
              formHint
            )}
            {trailingFooterSlot?.(value ?? inputValue)}
          </BaseBox>
        </BaseBox>
      )}
    </BaseBox>
  );
};

const BaseInputWithRef = React.forwardRef(_BaseInput);
const BaseInput = assignWithoutSideEffects(BaseInputWithRef, { displayName: 'BaseInput' });

export { BaseInput };
