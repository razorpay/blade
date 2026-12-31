## Component Name

Card

## Description

Cards are containers that group related content and actions on a single topic. They help separate content into distinct sections, making interfaces easier to scan and understand. Cards support various layouts with customizable headers, bodies, and footers, enabling consistent presentation of information while providing clear interaction points for users.

## Important Constraints

- Allowed `Card` children depend on `variant`:
  - `primary` (default): `CardHeader`, `CardBody`, `CardFooter`
  - `secondary`: `CardBody` only
- Use `TicketCard` for ticket/coupon layouts and `InfoCard` for two-tone header/body layouts

Make sure to only follow structure as given in the examples below. Fragments are also not allowed as children in these components.

- `CardHeader` component only accepts `CardHeaderLeading`, `CardHeaderTrailing` components as children
- `CardFooter` component only accepts `CardFooterLeading`, `CardFooterTrailing` components as children

## TypeScript Types

The following types define the props that the Card component and its subcomponents accept:

```typescript
type CardSpacingValueType = 'spacing.0' | 'spacing.3' | 'spacing.4' | 'spacing.5' | 'spacing.7';

// Box size value: a CSS size string/number or a responsive object, e.g. `{ base: '100%', m: '320px' }`
type BoxSizeValue = string | number | Partial<Record<'base' | 's' | 'm' | 'l' | 'xl', string | number>>;

// Blade icon component, e.g. `PlusIcon`
type IconComponent = React.ComponentType<{
  size?: 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge' | '2xlarge';
  color?: string;
}>;

export type CardProps = {
  /**
   * Card contents. Structure depends on `variant` — see Important Constraints.
   */
  children: React.ReactNode;
  /**
   * Sets the visual variant of the Card
   *
   * - `primary`: Standard card with full composition (CardHeader, CardBody, CardFooter)
   * - `secondary`: Simplified card that only accepts CardBody as children
   *
   * @default 'primary'
   */
  variant?: 'primary' | 'secondary';
  /**
   * Sets the background color of the Card
   *
   * @default `surface.background.gray.intense`
   * @deprecated No-op. Card always uses `surface.background.gray.intense`.
   */
  backgroundColor?:
    | 'surface.background.gray.intense'
    | 'surface.background.gray.moderate'
    | 'surface.background.gray.subtle';
  /**
   * Sets the border radius of the Card
   *
   * @default `medium`
   * @deprecated No-op. Card always uses `medium` border radius.
   */
  borderRadius?: 'medium' | 'large' | 'xlarge';
  /**
   * Sets the elevation for Cards
   *
   * eg: `theme.elevation.midRaised`
   *
   * @deprecated No-op. Card always uses a custom elevation.
   */
  elevation?: 'none' | 'lowRaised' | 'midRaised' | 'highRaised';
  /**
   * Sets the padding equally on all sides. Only few `spacing` tokens are allowed deliberately
   * @default `spacing.7`
   */
  padding?: 'spacing.0' | 'spacing.3' | 'spacing.4' | 'spacing.5' | 'spacing.7';
  /**
   * Sets the width of the card
   */
  width?: BoxSizeValue;
  /**
   * Sets the height of the card
   */
  height?: BoxSizeValue;
  /**
   * Sets minimum height of the card
   */
  minHeight?: BoxSizeValue;
  /**
   * Sets minimum width of the card
   */
  minWidth?: BoxSizeValue;
  /**
   * Sets maximum width of the card
   */
  maxWidth?: BoxSizeValue;
  /**
   * If `true`, the card will be in selected state
   * Card will have a primary color border around it.
   *
   * @default false
   */
  isSelected?: boolean;
  /**
   * If `true`, the card is disabled: it becomes non-interactive (`href`/`onClick` are ignored)
   * and is announced as disabled to assistive tech.
   *
   * `isDisabled` takes precedence over `isSelected`.
   *
   * @default false
   */
  isDisabled?: boolean;
  /**
   * Makes the Card linkable by setting the `href` prop
   *
   * @default undefined
   */
  href?: string;
  /**
   * Sets the `target` attribute for the linkable card
   */
  target?: string;
  /**
   * Sets the `rel` attribute for the linkable card
   */
  rel?: string;
  /**
   * Sets the accessibility label for the card
   * This is useful when the card has an `href` or `onClick` prop
   * Setting this will announce the label when the card is focused
   */
  accessibilityLabel?: string;
  /**
   * If `true`, the card will scale up on hover
   *
   * On mobile devices it will scale down on press
   *
   * @default false
   */
  shouldScaleOnHover?: boolean;
  /**
   * Callback triggered when the card is hovered
   */
  onHover?: () => void;
  /**
   * Callback triggered when the card is clicked
   */
  onClick?: (
    event: Platform.Select<{
      web: React.MouseEvent;
      native: unknown; // GestureResponderEvent from react-native
    }>,
  ) => void;
  /**
   * Sets the HTML element for the Card
   *
   * When `as` is set to `label`, the card will be rendered as a label element
   * This can be used to create a custom checkbox or radio button using the card
   *
   * @default undefined
   */
  as?: 'label';
  /**
   * Sets the size of the card header title
   *
   * @default 'large'
   */
  size?: 'large' | 'medium';
  /**
   * CSS cursor of the card (web only)
   */
  cursor?: string;
  opacity?: number;
  /**
   * CSS transition of the card (web only)
   */
  transition?: string;
  flexShrink?: number;
  /**
   * Sets the overflow behavior of the card content
   */
  overflow?: 'visible' | 'hidden' | 'clip' | 'scroll' | 'auto' | 'overlay';
  /**
   * Sets the horizontal overflow behavior of the card content
   */
  overflowX?: 'visible' | 'hidden' | 'clip' | 'scroll' | 'auto' | 'overlay';
  /**
   * Sets the vertical overflow behavior of the card content
   */
  overflowY?: 'visible' | 'hidden' | 'clip' | 'scroll' | 'auto' | 'overlay';
} & TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;

type CardBodyProps = {
  children: React.ReactNode;
  height?: BoxSizeValue;
} & TestID &
  DataAnalyticsAttribute;

type TicketCardProps = Omit<CardProps, 'variant'>;

type TicketCardBodyProps = TestID & DataAnalyticsAttribute & {
  children: React.ReactNode;
};

type TicketCardFooterProps = TestID & DataAnalyticsAttribute & {
  children: React.ReactNode;
};

type InfoCardProps = Omit<CardProps, 'variant'>;

type InfoCardBodyProps = TestID & DataAnalyticsAttribute & {
  children: React.ReactNode;
};

type InfoCardFooterProps = TestID & DataAnalyticsAttribute & {
  children: React.ReactNode;
};

type CardHeaderProps = {
  children?: React.ReactNode;
  /**
   * For spacing between divider and header title
   */
  paddingBottom?: CardSpacingValueType;
  /**
   * For spacing between body content and divider
   */
  marginBottom?: CardSpacingValueType;
  /**
   * @default true
   */
  showDivider?: boolean;
} & TestID &
  DataAnalyticsAttribute;

type CardHeaderLeadingProps = {
  title: string;
  subtitle?: string;
  /**
   * prefix element of Card
   *
   * Accepts: `CardHeaderIcon` component
   */
  prefix?: React.ReactNode;
  /**
   * suffix element of Card
   *
   * Accepts: `CardHeaderCounter` component
   */
  suffix?: React.ReactNode;
} & DataAnalyticsAttribute;

type CardHeaderTrailingProps = {
  /**
   * Renders a visual ornament in card header trailing section
   *
   * Accepts: `CardHeaderLink`, `CardHeaderText`, `CardHeaderIconButton`, `CardHeaderBadge`
   */
  visual?: React.ReactNode;
};

export type CardFooterAction = {
  text: string;
  type?: 'button' | 'reset' | 'submit';
  accessibilityLabel?: string;
  isLoading?: boolean;
  isDisabled?: boolean;
  icon?: IconComponent;
  iconPosition?: 'left' | 'right';
  onClick?: (event: React.MouseEvent) => void;
};

type CardFooterProps = {
  children?: React.ReactNode;
  /**
   * For spacing between divider and footer title
   */
  paddingTop?: CardSpacingValueType;
  /**
   * For spacing between body content and divider
   */
  marginTop?: CardSpacingValueType;
  /**
   * @default true
   */
  showDivider?: boolean;
} & TestID &
  DataAnalyticsAttribute;

type CardFooterLeadingProps = {
  title?: string;
  subtitle?: string;
} & DataAnalyticsAttribute;

type CardFooterTrailingProps = {
  actions?: {
    primary?: CardFooterAction;
    secondary?: CardFooterAction;
  };
} & DataAnalyticsAttribute;
```

## Usage Guidelines

**Do**

- Use `Card` to group related content and actions on a single topic with a consistent elevated surface.
- Compose using the prescribed structure: `CardHeader` + `CardBody` + `CardFooter` for the primary variant.
- Use `CardHeaderIcon`, `CardHeaderCounter`, `CardHeaderBadge` for header visual elements — not raw components.
- Use `onClick` or `href` to make cards interactive; provide `accessibilityLabel` for interactive cards.
- Use `variant="secondary"` for cards inside a card. It is a flat gray surface, so the outer card's border and inner shadow don't repeat. It only takes `CardBody`, so put any title inside the body. This is a default: if the user or the design asks for white inner cards, use `primary`.
- Keep cards `primary` when they sit directly on the page, with or without a header.
- Use `TicketCard` with `TicketCardBody` and `TicketCardFooter` for coupon/ticket layouts.
- Use `InfoCard` with `InfoCardBody` and `InfoCardFooter` for two-tone body/footer layouts.

**Don't**

- Don't pass arbitrary children directly — allowed children depend on `variant` (see Important Constraints).
- Don't use React Fragments as Card children — they are not allowed.
- Don't use deprecated props (`backgroundColor`, `borderRadius`, `elevation`) — they are no-ops.
- Don't use `Box` with elevation for card-like surfaces — use `Card` for content grouping with structure.
- Don't put more than 2 actions (primary + secondary) in CardFooter.
- Don't use raw `IconButton` in header trailing — only tertiary variant IconButton via `CardHeaderIconButton` is allowed.

## Example

### Basic Card with Header, Body, and Footer

A complete Card with header, body, and footer sections. Shows how to combine all Card components including icons, titles, badges, and actions.

```tsx
import {
  Card,
  CardBody,
  CardFooter,
  CardFooterLeading,
  CardFooterTrailing,
  CardHeader,
  CardHeaderLeading,
  CardHeaderTrailing,
  CardHeaderIcon,
  CardHeaderCounter,
  CardHeaderBadge,
  Text,
  InfoIcon,
} from '@razorpay/blade/components';

const BasicCardExample = () => {
  return (
    <Card>
      <CardHeader>
        <CardHeaderLeading
          title="Card Header"
          subtitle="Subtitle text that explains more"
          prefix={<CardHeaderIcon icon={InfoIcon} />}
          suffix={<CardHeaderCounter value={12} />}
        />
        <CardHeaderTrailing visual={<CardHeaderBadge color="positive">NEW</CardHeaderBadge>} />
      </CardHeader>
      <CardBody>
        <Text>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum efficitur nisl nec
          dapibus volutpat. Sed vitae fringilla justo, in finibus metus. Nulla facilisi. Nunc ac
          luctus nisi, a ultrices purus.
        </Text>
      </CardBody>
      <CardFooter>
        <CardFooterLeading title="Card footer title" subtitle="Subtitle with more information" />
        <CardFooterTrailing
          actions={{
            primary: {
              onClick: () => console.log('Primary action clicked'),
              text: 'Accept',
            },
            secondary: {
              onClick: () => console.log('Secondary action clicked'),
              text: 'Cancel',
            },
          }}
        />
      </CardFooter>
    </Card>
  );
};
```

### Ticket Card

Two stacked content regions split by a perforated tear line with side notches. Use `isSelected` for a primary border and `isDisabled` for a dashed, non-interactive state.

```tsx
import {
  TicketCard,
  TicketCardBody,
  TicketCardFooter,
  Box,
  Text,
  Amount,
} from '@razorpay/blade/components';

const TicketCardExample = () => (
  <TicketCard width="280px">
    <TicketCardBody>
      <Box display="flex" flexDirection="column" gap="spacing.2">
        <Text weight="semibold">Razorpay Summit 2026</Text>
        <Text size="small" color="surface.text.gray.subtle">
          General Admission
        </Text>
      </Box>
    </TicketCardBody>
    <TicketCardFooter>
      <Box display="flex" flexDirection="row" justifyContent="space-between" alignItems="center">
        <Box display="flex" flexDirection="column">
          <Text size="small" color="surface.text.gray.subtle">
            Seat
          </Text>
          <Text weight="semibold">A-24</Text>
        </Box>
        <Amount value={4999} type="body" weight="semibold" />
      </Box>
    </TicketCardFooter>
  </TicketCard>
);
```


### Info Card

Two-tone card with an emphasized header section over a subtle body section, wrapped by a single rounded border. No perforation or notches.

```tsx
import { InfoCard, InfoCardBody, InfoCardFooter, Box, Text } from '@razorpay/blade/components';

const InfoCardExample = () => (
  <InfoCard width="280px" isSelected>
    <InfoCardBody>
      <Box display="flex" flexDirection="row" justifyContent="space-between" alignItems="center">
        <Text weight="semibold">Razorpay Summit 2026</Text>
        <Text size="small" color="surface.text.gray.subtle">
          Selected
        </Text>
      </Box>
    </InfoCardBody>
    <InfoCardFooter>
      <Box display="flex" flexDirection="column" gap="spacing.2">
        <Text size="small" color="surface.text.gray.subtle">
          Venue
        </Text>
        <Text weight="semibold">Jio World Convention Centre, Mumbai</Text>
      </Box>
    </InfoCardFooter>
  </InfoCard>
);
```

### Metric Card

A card displaying metrics with dynamic data visualization, hover effects, and responsive layout. Shows how to combine Card with data display components.

```tsx
import {
  Card,
  CardHeader,
  CardHeaderLeading,
  CardHeaderTrailing,
  CardHeaderLink,
  CardHeaderBadge,
  CardBody,
  Box,
  Text,
  Amount,
  ArrowSquareUpIcon,
  ArrowRightIcon,
  useTheme,
} from '@razorpay/blade/components';
import { useBreakpoint } from '@razorpay/blade/utils';

const MetricCard = () => {
  const { theme } = useTheme();
  const { matchedDeviceType } = useBreakpoint(theme);
  const isMobile = matchedDeviceType === 'mobile';

  return (
    <Card
      backgroundColor="surface.background.gray.intense"
      maxWidth="500px"
      minWidth="300px"
      padding="spacing.5"
      size="medium"
    >
      <CardHeader showDivider={false}>
        <CardHeaderLeading
          title={isMobile ? 'TPV' : 'Total Payment Volume'}
          subtitle={
            isMobile ? 'TPV for the current month' : 'Total Payment Volume for the current month'
          }
        />
        <CardHeaderTrailing
          visual={
            isMobile ? (
              <CardHeaderLink href="/" icon={ArrowRightIcon} iconPosition="right">
                Chart settings
              </CardHeaderLink>
            ) : (
              <CardHeaderBadge color="positive">New</CardHeaderBadge>
            )
          }
        />
      </CardHeader>
      <CardBody>
        <Box display="flex" flexDirection={isMobile ? 'row' : 'column'} gap="spacing.5">
          <Box display="flex" flexDirection="column" justifyContent="flex-end">
            <Box display="flex" flexDirection="row" gap="spacing.3" alignItems="center">
              <Amount
                value={1000}
                color="surface.text.gray.normal"
                weight="semibold"
                size="2xlarge"
                type="heading"
              />
              <Box display="flex" flexDirection="row" gap="spacing.1" alignItems="center">
                <ArrowSquareUpIcon color="interactive.icon.positive.normal" />
                <Text color="interactive.text.positive.normal">12</Text>
              </Box>
            </Box>
          </Box>
          {/* Add your chart/graph component here */}
        </Box>
      </CardBody>
    </Card>
  );
};
```

### Interactive Cards

This example demonstrates how to create a group of cards that can be multi-selected using checkboxes, with validation and error states.

/\*
AI Implementation Notes:

1.  Simple interactive card:
    <Card
    shouldScaleOnHover
    isSelected={isSelected}
    onClick={() => setIsSelected(!isSelected)}
    accessibilityLabel="Card Name"

    >   <CardHeader>

        <CardHeaderLeading title="Title" subtitle="Subtitle" prefix={<CardHeaderIcon icon={Icon} />} />

      </CardHeader>
      <CardBody>
        <Text>Content</Text>
      </CardBody>
    </Card>

2.  Radio button version:
    - Use RadioGroup instead of CheckboxGroup
    - Single state: const [selected, setSelected] = useState('')
    - onChange: ({ value }) => setSelected(value)
    - isSelected check: selected === option.value
    - Remove max selection logic
      \*/

```tsx
import {
  Card,
  CardBody,
  CardHeaderLeading,
  CardHeaderIcon,
  Box,
  Text,
  Button,
  List,
  ListItem,
  ListItemText,
  Divider,
  CheckboxGroup,
  Checkbox,
  RazorpayIcon,
} from '@razorpay/blade/components';
import React from 'react';

type ProductOption = {
  value: string;
  title: string;
  subtitle: string;
  features: string[];
};

const productOptions: ProductOption[] = [
  {
    value: 'payment-gateway',
    title: 'Payment Gateway',
    subtitle: 'Accept online payments',
    features: [
      '100+ payment methods',
      'UPI, Cards, Netbanking, Wallets',
      'Industry-leading success rates',
      'Real-time payment tracking',
    ],
  },
  {
    value: 'payment-links',
    title: 'Payment Links',
    subtitle: 'Share & collect payments',
    features: [
      'No coding required',
      'Share via SMS, email, WhatsApp',
      'Instant payment collection',
      'Custom branding options',
    ],
  },
  {
    value: 'payment-pages',
    title: 'Payment Pages',
    subtitle: 'Create online store',
    features: [
      'Ready-to-use online store',
      'Product catalog management',
      'Inventory tracking',
      'Mobile-optimized checkout',
    ],
  },
];

const ProductCard = ({
  option,
  isSelected,
  children,
}: {
  option: ProductOption;
  isSelected: boolean;
  children: React.ReactNode;
}) => (
  <Card
    as="label"
    isSelected={isSelected}
    marginBottom="spacing.3"
    width={{ s: '100%', m: '400px' }}
    shouldScaleOnHover
    accessibilityLabel={`Select ${option.title}`}
  >
    <CardBody>
      <Box display="flex" flexDirection="row" gap="spacing.3" alignItems="flex-start">
        <CardHeaderLeading
          title={option.title}
          subtitle={option.subtitle}
          prefix={<CardHeaderIcon icon={RazorpayIcon} />}
        />
        {children}
      </Box>
      <Divider marginY="spacing.3" />
      <List variant="unordered">
        {option.features.map((feature, index) => (
          <ListItem key={index}>
            <ListItemText>{feature}</ListItemText>
          </ListItem>
        ))}
      </List>
    </CardBody>
  </Card>
);

const ProductSelection = () => {
  const [selectedProducts, setSelectedProducts] = React.useState<string[]>([]);
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const hasError = isSubmitted && selectedProducts.length === 0;
  const hasMaxError = selectedProducts.length > 3;
  const validationState = hasError || hasMaxError ? 'error' : 'none';
  const errorText = hasError
    ? 'Please select at least one product'
    : hasMaxError
    ? 'Maximum 3 products allowed'
    : undefined;

  return (
    <Box display="flex" gap="spacing.6" flexDirection="column">
      <Box>
        <Text marginBottom="spacing.4" weight="semibold" size="large">
          Multi-Select Products
        </Text>
        <CheckboxGroup
          value={selectedProducts}
          onChange={({ values }) => setSelectedProducts(values)}
          label="Which products do you want to use?"
          necessityIndicator="required"
          validationState={validationState}
          errorText={errorText}
          helpText="Select 1-3 products to start with"
          orientation="horizontal"
          flexWrap="wrap"
        >
          {productOptions.map((option) => (
            <ProductCard
              key={option.value}
              option={option}
              isSelected={selectedProducts.includes(option.value)}
            >
              <Checkbox value={option.value} />
            </ProductCard>
          ))}
        </CheckboxGroup>

        <Box
          marginTop="spacing.4"
          display="flex"
          justifyContent="space-between"
          alignItems="center"
        >
          <Button onClick={() => setIsSubmitted(true)} variant="primary">
            Continue
          </Button>
          {selectedProducts.length > 0 && (
            <Text color="surface.text.gray.subtle">Selected: {selectedProducts.length}/3</Text>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default ProductSelection;
```
