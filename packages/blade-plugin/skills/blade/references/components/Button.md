## Component Name

Button

## Description

The Button component is a versatile interactive element used for triggering actions within an application. It supports multiple variants, sizes, and colors to accommodate different UI requirements and hierarchies. Buttons can contain text, icons, or both, and feature various states including disabled and loading to provide clear feedback to users during interactions.

## Important Constraints

- `variant="tertiary"` can only be used with `color="primary"` or `color="white"`
- `color="neutral"` can only be used with `variant="primary"`
- **`hoverEffect` is for Razorpay products only.** Its `razorsense` and `ray-investigate` values are not under Blade's MIT License; the rest of Button is. See the [Ray and RazorSense License](https://github.com/razorpay/blade/blob/master/packages/blade/LICENSE-RAY-RAZORSENSE.md).
- `hoverEffect` works only on two buttons: `"razorsense"` on `variant="primary"` with `color="neutral"`, and `"ray-investigate"` on `variant="secondary"` with the default `color="primary"`. Anywhere else it turns itself off and the button keeps its own hover: quietly in production, while development throws for a wrong variant or color and warns where it gives way (below)
- `hoverEffect="razorsense"` works only with `variant="primary"` and `color="neutral"` (on any other Button it throws in development). It isn't supported inside a `ButtonGroup` (a ButtonGroup has no neutral color), on an `isFullWidth` button or on one wider than 300px (stretched by its container): there the button keeps its own hover (with a development warning)
- `hoverEffect="ray-investigate"` works only with `variant="secondary"` and the default `color="primary"` (on another Button it throws in development), on a labelled button that can widen: in a `ButtonGroup`, with `isFullWidth` or icon-only it gives way and the button keeps its own hover (with a development warning), and so it does where its container sets its width (stretched in a column, a grid cell), as it can't widen there, and in a right-to-left layout (it's laid out left to right). Give it free space to its right. More Ray actions will come as new `ray-` values
- A `hoverEffect` plays on hover and on keyboard focus. It makes its canvases only while the pointer is on or near the button, or while the button has keyboard focus, and lets them go once the pointer moves away or focus leaves, so a page can hold many of these buttons: at most 3 hold their canvases at once (6 WebGL contexts at most in all: RazorSense's, and each held Ray's search film; Chrome keeps 16). Nothing of it downloads as the button mounts: its code (about 48 KB gzipped for `razorsense`, with only the comp it draws: its color scheme's, and 89 KB for `ray-investigate`, which draws its strip without the RazorSense engine) is fetched once the pointer comes within 150px of the button or a keyboard focuses it, and the button keeps its own hover until it arrives (on a fast connection, before the pointer reaches the button; on a cold 4G connection the first hover comes a fraction of a second later). On a device that can't hover (a phone), it loads only once a keyboard focuses the button (a tap doesn't count) or a mouse moves near it

## TypeScript Types

The following types represent the props that the Button component accepts. These types allow you to properly configure the button according to your needs.

```typescript
/**
 * Props for the Button component
 */
type ButtonProps = {
  /**
   * The text content of the button
   * Required when icon is not provided
   */
  children?: string | number | (string | number)[];

  /**
   * Button variant that defines the visual style
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary' | 'tertiary';

  /**
   * Color theme of the button
   * Note: Not all color and variant combinations are valid
   * @default 'primary'
   */
  color?: 'primary' | 'white' | 'positive' | 'negative' | 'neutral';

  /**
   * A hover effect (web only). It works only on two buttons: `razorsense` on `variant="primary"` with `color="neutral"`, and
   * `ray-investigate` on `variant="secondary"` with the default `color="primary"`. Anywhere else it turns itself off and the
   * button keeps its own hover (quietly in production; development throws for a wrong variant or color and warns where it gives way)
   * It plays while the button is hovered or focused from the keyboard (follows the color scheme; a click's focus doesn't count).
   * Each value is one whole behaviour
   * `razorsense`: RazorSense plays on the button. Only for `variant="primary"` with `color="neutral"`, at any size (an
   * icon-only button plays its own square version), up to 300px wide; not on a full-width button, one wider than 300px or one
   * inside a ButtonGroup (it has no neutral color), which keep their own hover
   * `ray-investigate`: RazorSense and a text wash, and the button widens to the right for Ray, who whips out his magnifying
   * glass and searches for as long as it's hovered or focused. Only for `variant="secondary"` with the default `color="primary"`, at
   * any size: it all scales with the button's height. In a ButtonGroup, full width, icon-only, stretched by its container or right to left it gives way, and the
   * button keeps its own hover. More Ray actions will come as new `ray-` values
   */
  hoverEffect?: 'razorsense' | 'ray-investigate';

  /**
   * Icon to display in the button
   * Accepts an icon component from Blade
   */
  icon?: IconComponent;

  /**
   * Position of the icon relative to the button text
   * @default 'left'
   */
  iconPosition?: 'left' | 'right';

  /**
   * Size of the button
   * @default 'medium'
   */
  size?: 'xsmall' | 'small' | 'medium' | 'large';

  /**
   * Whether the button is disabled
   * @default false
   */
  isDisabled?: boolean;

  /**
   * Whether the button is in a loading state
   * @default false
   */
  isLoading?: boolean;

  /**
   * Whether the button should take the full width of its container
   * @default false
   */
  isFullWidth?: boolean;

  /**
   * The accessible label for the button
   * Required for icon-only buttons
   */
  accessibilityLabel?: string;

  /**
   * Function called when the button is clicked
   */
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;

  /**
   * URL that the button should navigate to when clicked
   * When provided, the button renders as an anchor (<a>) element
   */
  href?: string;

  /**
   * Where to open the linked URL
   * Only applicable when href is provided
   */
  target?: string;

  /**
   * Relationship between the current page and the linked URL
   * Only applicable when href is provided
   */
  rel?: string;

  /**
   * The type of the button element
   * @default 'button'
   */
  type?: 'button' | 'submit' | 'reset';

  /**
   * Sets tabindex property on the button element
   */
  tabIndex?: number;

  /**
   * Ref object for the button element
   */
  ref?: React.RefObject<HTMLButtonElement | HTMLAnchorElement>;
} & BladeCommonEvents &
  StyledPropsBlade &
  TestID &
  DataAnalyticsAttribute;

/**
 * Type for icon components
 */
type IconComponent = React.ComponentType<{
  size?: 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge' | '2xlarge';
  color?: string;
}>;

/**
 * Common event handlers accepted by interactive Blade components (web)
 */
type BladeCommonEvents = {
  onBlur?: React.FocusEventHandler;
  onFocus?: React.FocusEventHandler;
  onMouseLeave?: React.MouseEventHandler;
  onMouseMove?: React.MouseEventHandler;
  onMouseDown?: React.MouseEventHandler;
  onMouseUp?: React.MouseEventHandler;
  onPointerDown?: React.PointerEventHandler;
  onPointerEnter?: React.PointerEventHandler;
  onTouchStart?: React.TouchEventHandler;
  onTouchEnd?: React.TouchEventHandler;
};
```

## Usage Guidelines

**Do**

- Use `Button` for primary actions and calls-to-action that trigger operations (submit, save, create).
- Use `variant` to establish visual hierarchy: `"primary"` for main actions, `"secondary"` for supporting, `"tertiary"` for de-emphasized.
- Use `href` prop to render as an anchor element when the button navigates to a URL.
- Use `isLoading` to show feedback during async operations.
- Use `icon` with `iconPosition` for visual reinforcement of the action.
- Use `color="neutral"` with `hoverEffect="razorsense"` for an AI-led primary action (Ask Ray, send in an AI chat box).
- Use `hoverEffect="ray-investigate"` on a secondary button whose action Ray carries out (Investigate).
- When Ray is unavailable or the merchant is offline, disable the button (`isDisabled`); the hover effect doesn't play on a disabled button, nor on a loading one (`isLoading`). On a link Button (`href`), `isDisabled` turns its hover effect off too, though Blade keeps the link itself enabled.

**Don't**

- Don't use `Button` for icon-only actions in tight spaces — use `IconButton` instead.
- Don't use `Button` for navigation text that looks like a link — use `Link` instead.
- Don't use `variant="tertiary"` with `color="positive"` or `color="negative"` — tertiary only supports `"primary"` and `"white"`.
- Don't use `color="neutral"` with `variant="secondary"` or `"tertiary"` — neutral is a primary button only.
- Don't add `hoverEffect` to every button on a page — keep it for the AI actions.
- Don't use `type="password"` on TextInput — but relevant here: don't pass `type="submit"` accidentally without a form context.
- Don't use `Button` without text or `accessibilityLabel` when using icon-only mode.

## Example

Here are comprehensive examples demonstrating various ways to use the Button component:

### Basic Button Variants, Sizes, and Colors

This example demonstrates different button variants, sizes, and colors in a payment form.

```tsx
import React, { useState } from 'react';
import {
  Button,
  Box,
  Text,
  Heading,
  CreditCardIcon,
  ArrowRightIcon,
  ShieldIcon,
} from '@razorpay/blade/components';

const PaymentFormExample = () => {
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePayment = () => {
    setIsProcessing(true);
    // Simulate payment processing
    setTimeout(() => {
      setIsProcessing(false);
      // Handle success
    }, 2000);
  };

  return (
    <Box
      padding="spacing.5"
      backgroundColor="surface.background.gray.subtle"
      borderRadius="medium"
      maxWidth="500px"
    >
      <Heading size="large" marginBottom="spacing.4">
        Complete Payment
      </Heading>

      <Text marginBottom="spacing.5">
        Please select a payment option and complete your transaction.
      </Text>

      {/* Primary button - Large size with icon on the right */}
      <Button
        variant="primary"
        color="primary"
        size="large"
        icon={CreditCardIcon}
        iconPosition="right"
        isFullWidth
        isLoading={isProcessing}
        onClick={handlePayment}
        marginBottom="spacing.4"
        testID="pay-button"
        data-analytics="payment-button-click"
      >
        Pay Now ₹1,999
      </Button>

      {/* Secondary button - Medium size */}
      <Button
        variant="secondary"
        color="primary"
        size="medium"
        icon={ArrowRightIcon}
        iconPosition="right"
        isFullWidth
        marginBottom="spacing.4"
        onClick={() => console.log('Save for later')}
      >
        Save for Later
      </Button>

      {/* Tertiary button - Small size with left icon */}
      <Button
        variant="tertiary"
        color="primary"
        size="small"
        icon={ShieldIcon}
        iconPosition="left"
        href="https://razorpay.com/terms"
        target="_blank"
        rel="noopener noreferrer"
        marginBottom="spacing.5"
      >
        View Terms & Conditions
      </Button>

      {/* Extra small icon-only button */}
      <Box display="flex" justifyContent="flex-end">
        <Button
          variant="tertiary"
          size="xsmall"
          icon={CreditCardIcon}
          accessibilityLabel="View payment methods"
          onClick={() => console.log('View payment methods')}
        />
      </Box>
    </Box>
  );
};

export default PaymentFormExample;
```

### Interactive Button with State Management

This example demonstrates buttons with dynamic states and interactions.

```tsx
import React, { useState } from 'react';
import { Button, Box, Text, CheckIcon, RefreshIcon } from '@razorpay/blade/components';

const SimpleToggleExample = () => {
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleActivate = () => {
    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setIsActive(true);
    }, 1000);
  };

  const handleReset = () => {
    setIsActive(false);
  };

  return (
    <Box
      padding="spacing.5"
      backgroundColor="surface.background.gray.subtle"
      borderRadius="medium"
      maxWidth="400px"
    >
      <Text marginBottom="spacing.4">
        {isActive ? 'Feature is now active!' : 'Activate this feature to continue'}
      </Text>

      <Box display="flex" gap="spacing.3">
        {!isActive ? (
          <Button
            variant="primary"
            icon={CheckIcon}
            iconPosition="right"
            isLoading={isLoading}
            onClick={handleActivate}
          >
            Activate
          </Button>
        ) : (
          <Button variant="secondary" icon={RefreshIcon} iconPosition="left" onClick={handleReset}>
            Reset
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default SimpleToggleExample;
```

### AI Actions: Neutral Button with RazorSense and Secondary Button with Ray

The neutral primary button with `hoverEffect="razorsense"` plays RazorSense on hover or keyboard focus; the secondary button with `hoverEffect="ray-investigate"` widens for Ray, who searches while it's hovered or focused.

```tsx
import React from 'react';
import { Button, Box, ArrowRightIcon } from '@razorpay/blade/components';

const AiActionsExample = () => {
  return (
    <Box display="flex" gap="spacing.4" alignItems="center">
      <Button
        variant="primary"
        color="neutral"
        hoverEffect="razorsense"
        onClick={() => console.log('Ask Ray')}
      >
        Ask Ray
      </Button>
      <Button
        variant="primary"
        color="neutral"
        hoverEffect="razorsense"
        icon={ArrowRightIcon}
        accessibilityLabel="Send"
        onClick={() => console.log('Send')}
      />
      <Button
        variant="secondary"
        size="small"
        hoverEffect="ray-investigate"
        onClick={() => console.log('Investigate')}
      >
        Investigate
      </Button>
    </Box>
  );
};

export default AiActionsExample;
```
