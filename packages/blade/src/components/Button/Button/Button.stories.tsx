import type { StoryFn, Meta } from '@storybook/react-vite';
import { Title, Description, Heading } from '@storybook/addon-docs/blocks';
import type { ReactElement } from 'react';
import React, { useState } from 'react';
import styled from 'styled-components';
import type { ButtonProps } from './Button';
import ButtonComponent from './Button';
import { BaseText } from '~components/Typography/BaseText';
import { ArrowRightIcon, CreditCardIcon, UserIcon } from '~components/Icons';
import { Text, Heading as HeadingComponent } from '~components/Typography';
import iconMap from '~components/Icons/iconMap';
import BaseBox from '~components/Box/BaseBox';
import { Sandbox } from '~utils/storybook/Sandbox';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import type { BladeElementRef } from '~utils/types';
import {
  getBladeCommonEventArgTypes,
  getStyledPropsArgTypes,
} from '~components/Box/BaseBox/storybookArgTypes';
import { castWebType } from '~utils';
import { Box } from '~components/Box';
import { ButtonGroup } from '~components/ButtonGroup';

const Page = (): ReactElement => {
  return (
    <StoryPageWrapper
      componentDescription="This is the Button component which can be used for various CTAs. It is available in 3 different variants."
      componentName="Button"
      figmaURL="https://www.figma.com/proto/jubmQL9Z8V7881ayUD95ps/Blade-DSL?type=design&node-id=74881-74603&t=2pKzbmnd3phWhn1M-1&scaling=min-zoom&page-id=614%3A1&mode=design"
    >
      <Title>Usage</Title>
      <Sandbox showConsole>
        {`
        import { Button } from '@razorpay/blade/components'
        
        function App() {
          return (
            // Try changing variant here to secondary
            <Button 
              variant="primary" 
              onClick={() => console.log('Tadaaaa')}
            >
              Click Me!
            </Button>
          )
        }

        export default App;
      `}
      </Sandbox>
      <Heading>Usage with Icon</Heading>
      <Description markdown="`icon` prop accepts an `IconComponent` of Blade which should be used as:" />
      <code>{`import { Button, CreditCardIcon } from '@razorpay/blade/components'; \n\n\u003CButton icon={CreditCardIcon}>Pay Now\u003C/Button>`}</code>
      <br />
      <br />
    </StoryPageWrapper>
  );
};

export default {
  title: 'Components/Button',
  component: ButtonComponent,
  args: {
    variant: 'primary',
    color: 'primary',
    children: 'Pay Now',
    onClick: (): void => {
      console.log('clicked');
    },
    isDisabled: false,
    size: 'medium',
    iconPosition: 'left',
    isFullWidth: false,
    type: 'button',
  },
  tags: ['autodocs'],
  argTypes: {
    ...getStyledPropsArgTypes(),
    ...getBladeCommonEventArgTypes(),
    icon: {
      name: 'icon',
      type: 'select',
      options: Object.keys(iconMap),
      mapping: iconMap,
    },
    // the web-only props' platform brand: a type marker, not a prop
    __brand__: {
      table: {
        disable: true,
      },
    },
    hoverEffect: {
      // 'razorsense' plays on the neutral primary button, 'ray-investigate' on a secondary one: on any other button the
      // stories leave it off (argsFor)
      control: { type: 'select' },
      options: ['none', 'razorsense', 'ray-investigate'],
      mapping: { none: undefined },
    },
  },
  parameters: {
    docs: {
      page: Page,
    },
  },
} as Meta<ButtonProps>;

type ButtonStoryArgs = Omit<ButtonProps, 'children'>;

// a story gives each button only what it can take: `color="neutral"` and `hoverEffect="razorsense"` are the neutral primary button's,
// `hoverEffect="ray-investigate"` the default secondary's (`color="primary"`; on any other button they throw in development)
const argsFor = (
  { hoverEffect, ...args }: ButtonStoryArgs,
  variant: NonNullable<ButtonProps['variant']>,
  color = args.color,
): ButtonStoryArgs => ({
  ...args,
  color: color === 'neutral' && variant !== 'primary' ? undefined : color,
  ...(hoverEffect === 'razorsense' && variant === 'primary' && color === 'neutral'
    ? { hoverEffect }
    : null),
  ...(hoverEffect?.startsWith('ray-') &&
  variant === 'secondary' &&
  (color ?? 'primary') === 'primary'
    ? { hoverEffect }
    : null),
});

const ButtonTemplate: StoryFn<typeof ButtonComponent> = ({ children = 'Button', ...args }) => {
  return (
    <ButtonComponent {...argsFor(args, args.variant ?? 'primary')}>{children}</ButtonComponent>
  );
};

const StyledBaseText = styled(BaseText)({ padding: '8px 0px' });
const ButtonWithSizeTemplate: StoryFn<typeof ButtonComponent> = ({
  children = 'Button',
  ...args
}) => {
  return (
    <>
      <StyledBaseText fontWeight="bold">xsmall</StyledBaseText>
      <ButtonComponent {...argsFor(args, args.variant ?? 'primary')} size="xsmall">
        {children}
      </ButtonComponent>

      <StyledBaseText fontWeight="bold">small</StyledBaseText>
      <ButtonComponent {...argsFor(args, args.variant ?? 'primary')} size="small">
        {children}
      </ButtonComponent>

      <StyledBaseText fontWeight="bold">medium</StyledBaseText>
      <ButtonComponent {...argsFor(args, args.variant ?? 'primary')} size="medium">
        {children}
      </ButtonComponent>

      <StyledBaseText fontWeight="bold">large</StyledBaseText>
      <ButtonComponent {...argsFor(args, args.variant ?? 'primary')} size="large">
        {children}
      </ButtonComponent>
    </>
  );
};

const ButtonWithVariantTemplate: StoryFn<typeof ButtonComponent> = ({
  children = 'Button',
  ...args
}) => {
  return (
    <>
      <StyledBaseText fontWeight="bold">Primary</StyledBaseText>
      <ButtonComponent {...argsFor(args, 'primary')} variant="primary">
        {children}
      </ButtonComponent>

      <StyledBaseText fontWeight="bold">Secondary</StyledBaseText>
      <ButtonComponent {...argsFor(args, 'secondary')} variant="secondary">
        {children}
      </ButtonComponent>

      <StyledBaseText fontWeight="bold">Tertiary</StyledBaseText>
      <ButtonComponent {...argsFor(args, 'tertiary')} variant="tertiary">
        {children}
      </ButtonComponent>
    </>
  );
};

const ButtonWithColorTemplate: StoryFn<typeof ButtonComponent> = ({
  children = 'Button',
  ...args
}) => {
  const colors: ButtonProps['color'][] = ['primary', 'white', 'positive', 'negative', 'neutral'];

  return (
    <>
      {colors.map((color) => {
        const textColor =
          color === 'white' ? 'surface.text.staticWhite.normal' : 'surface.text.staticBlack.normal';
        return (
          <BaseBox
            key={color}
            display="flex"
            flexDirection="row"
            gap="spacing.5"
            backgroundColor={color === 'white' ? 'surface.background.cloud.intense' : 'transparent'}
            margin="spacing.4"
            padding="spacing.5"
          >
            <BaseBox
              width="100px"
              margin="spacing.2"
              display="flex"
              justifyContent="center"
              alignItems="center"
            >
              <HeadingComponent marginBottom="spacing.3" color={textColor} size="medium">
                {color}
              </HeadingComponent>
            </BaseBox>
            <BaseBox margin="spacing.2">
              <Text marginBottom="spacing.3" color={textColor}>
                Primary
              </Text>
              <ButtonComponent {...argsFor(args, 'primary', color)} color={color} variant="primary">
                {children}
              </ButtonComponent>

              <ButtonComponent
                marginLeft="spacing.4"
                {...argsFor(args, 'primary', color)}
                color={color}
                variant="primary"
                isDisabled
              >
                {children}
              </ButtonComponent>
            </BaseBox>

            {color !== 'neutral' && (
              <BaseBox margin="spacing.2">
                <Text marginBottom="spacing.3" color={textColor}>
                  Secondary
                </Text>
                <ButtonComponent
                  {...argsFor(args, 'secondary', color)}
                  color={color}
                  variant="secondary"
                >
                  {children}
                </ButtonComponent>

                <ButtonComponent
                  marginLeft="spacing.4"
                  {...argsFor(args, 'secondary', color)}
                  color={color}
                  variant="secondary"
                  isDisabled
                >
                  {children}
                </ButtonComponent>
              </BaseBox>
            )}

            {(color == 'primary' || color == 'white') && (
              <BaseBox margin="spacing.2">
                <Text marginBottom="spacing.3" color={textColor}>
                  Tertiary
                </Text>
                <ButtonComponent
                  {...argsFor(args, 'tertiary', color)}
                  color={color}
                  variant="tertiary"
                >
                  {children}
                </ButtonComponent>

                <ButtonComponent
                  marginLeft="spacing.4"
                  {...argsFor(args, 'tertiary', color)}
                  color={color}
                  variant="tertiary"
                  isDisabled
                >
                  {children}
                </ButtonComponent>
              </BaseBox>
            )}
          </BaseBox>
        );
      })}
    </>
  );
};

export const Default = ButtonTemplate.bind({});
// Need to do this because of storybook's weird naming convention, More details here: https://storybook.js.org/docs/react/writing-stories/naming-components-and-hierarchy#single-story-hoisting
Default.storyName = 'Default';

export const ButtonWithColors = ButtonWithColorTemplate.bind({});
ButtonWithColors.storyName = 'Button with colors';

export const PrimaryButton = ButtonWithSizeTemplate.bind({});
PrimaryButton.storyName = 'Primary';
PrimaryButton.args = {
  variant: 'primary',
};
PrimaryButton.parameters = {
  docs: {
    description: {
      story: 'Primary Button in different sizes',
    },
  },
};

export const SecondaryButton = ButtonWithSizeTemplate.bind({});
SecondaryButton.storyName = 'Secondary';
SecondaryButton.args = {
  variant: 'secondary',
};
SecondaryButton.parameters = {
  docs: {
    description: {
      story:
        'Secondary Button in different sizes. Set `hoverEffect` to `ray-investigate` in Controls and hover a button: RazorSense and a text wash play, and it widens to the right for Ray, scaled to its height, who pulls out his magnifying glass and searches for as long as the pointer stays. Where it can’t widen (a ButtonGroup, full width, icon-only, stretched by its container) the button keeps its own hover',
    },
  },
};

export const TertiaryButton = ButtonWithSizeTemplate.bind({});
TertiaryButton.storyName = 'Tertiary';
TertiaryButton.args = {
  variant: 'tertiary',
};
TertiaryButton.parameters = {
  docs: {
    description: {
      story: 'Tertiary Button in different sizes',
    },
  },
};

export const ButtonAsLink = ButtonTemplate.bind({});
ButtonAsLink.args = {
  variant: 'primary',
  children: 'I am Link!',
  href: 'https://razorpay.com/',
  target: '_blank',
  rel: 'noopener noreferrer',
};

export const DisabledButton = ButtonWithVariantTemplate.bind({});
DisabledButton.storyName = 'Disabled';
DisabledButton.args = {
  isDisabled: true,
};
DisabledButton.parameters = {
  docs: {
    description: {
      story: 'Primary, Secondary & Tertiary buttons in disabled states',
    },
  },
};

export const IconLeftButton = ButtonWithVariantTemplate.bind({});
IconLeftButton.storyName = 'Left Icon';
IconLeftButton.args = {
  icon: CreditCardIcon,
  iconPosition: 'left',
};
IconLeftButton.parameters = {
  docs: {
    description: {
      story: 'Primary, Secondary & Tertiary buttons with an Icon on Left',
    },
    source: {
      code: `<Button variant='primary' icon={CreditCardIcon} iconPosition='left'>Pay Now</Button>
      \n<Button variant='secondary' icon={CreditCardIcon} iconPosition='left'>Pay Now</Button>
      \n<Button variant='tertiary' icon={CreditCardIcon} iconPosition='left'>Pay Now</Button>`,
      language: 'jsx',
      type: 'code',
    },
  },
};

export const IconRightButton = ButtonWithVariantTemplate.bind({});
IconRightButton.storyName = 'Right Icon';
IconRightButton.args = {
  icon: CreditCardIcon,
  iconPosition: 'right',
};
IconRightButton.parameters = {
  docs: {
    description: {
      story: 'Primary, Secondary & Tertiary buttons with an Icon on Right',
    },
    source: {
      code: `<Button variant='primary' icon={CreditCardIcon} iconPosition='right'>Pay Now</Button>
      \n<Button variant='secondary' icon={CreditCardIcon} iconPosition='right'>Pay Now</Button>
      \n<Button variant='tertiary' icon={CreditCardIcon} iconPosition='right'>Pay Now</Button>`,
      language: 'jsx',
      type: 'code',
    },
  },
};

export const IconOnlyButton = ButtonWithVariantTemplate.bind({});
IconOnlyButton.storyName = 'Icon Only';
IconOnlyButton.args = {
  icon: CreditCardIcon,
  children: '',
};
IconOnlyButton.parameters = {
  docs: {
    description: {
      story: 'Primary, Secondary & Tertiary buttons with only an Icon',
    },
    source: {
      code: `<Button variant='primary' icon={CreditCardIcon}  />
      \n<Button variant='secondary' icon={CreditCardIcon} />
      \n<Button variant='tertiary' icon={CreditCardIcon} />`,
      language: 'jsx',
      type: 'code',
    },
  },
};

const iconOnlyLoadingSizes = ['xsmall', 'small', 'medium', 'large'] as const;

const ButtonLoadingExample = (args: ButtonProps): React.ReactElement => {
  const [loading, setLoading] = useState(false);

  const toggle = (): void => setLoading((prev) => !prev);

  return (
    <>
      <ButtonComponent {...args} isLoading={loading} />
      <BaseBox marginTop="spacing.3" />
      <Text>Open voice over (fn+⌘+F5) to hear loading state being announced</Text>
      <BaseBox marginTop="spacing.3" />
      <ButtonComponent size="small" variant="secondary" onClick={toggle}>
        Toggle loading
      </ButtonComponent>

      {/*
        Icon-only buttons are square, so the loader has to fit a 28px box at the
        smallest size and step up on the 48px one. Driven by the same toggle so both
        shapes can be compared in the same state.
      */}
      <BaseBox marginTop="spacing.7" />
      <Text weight="semibold">Icon only</Text>
      <BaseBox marginTop="spacing.3" />
      <BaseBox display="flex" flexDirection="row" alignItems="center" gap="spacing.6">
        {iconOnlyLoadingSizes.map((size) => (
          <BaseBox
            key={size}
            display="flex"
            flexDirection="column"
            alignItems="center"
            gap="spacing.2"
          >
            <ButtonComponent
              size={size}
              icon={CreditCardIcon}
              isLoading={loading}
              accessibilityLabel="Pay now"
            />
            <Text size="small" color="surface.text.gray.muted">
              {size}
            </Text>
          </BaseBox>
        ))}
      </BaseBox>
    </>
  );
};

const ButtonLoadingTemplate: StoryFn<typeof ButtonComponent> = ({
  children = 'Button',
  ...args
}) => {
  return <ButtonLoadingExample {...args}>{children}</ButtonLoadingExample>;
};

export const ButtonLoading = ButtonLoadingTemplate.bind({});
ButtonLoading.parameters = {
  docs: {
    description: {
      story:
        'Loading state for the button with live announce accessibility support. The indicator is a 3-dot loader; the dots are hidden from assistive tech since the button already announces start/stop. The icon-only row shows the same state on square buttons, where the loader steps up to its large size on `size="large"`.',
    },
  },
};

export const FullWidthButton = ButtonWithVariantTemplate.bind({});
FullWidthButton.storyName = 'Full Width';
FullWidthButton.args = {
  isFullWidth: true,
};
FullWidthButton.argTypes = {
  // a full-width button keeps its normal hover: no hover effect to switch on
  hoverEffect: {
    table: {
      disable: true,
    },
  },
};
FullWidthButton.parameters = {
  docs: {
    description: {
      story: 'Primary, Secondary & Tertiary buttons with full width',
    },
  },
};

const HOVER_EFFECT_SIZES: NonNullable<ButtonProps['size']>[] = [
  'xsmall',
  'small',
  'medium',
  'large',
];

const HoverEffectRow = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.ReactElement => (
  <BaseBox display="flex" flexDirection="column" gap="spacing.3">
    <Text size="small" color="surface.text.gray.muted">
      {label}
    </Text>
    <BaseBox display="flex" flexDirection="row" flexWrap="wrap" gap="spacing.5" alignItems="center">
      {children}
    </BaseBox>
  </BaseBox>
);

export const HoverEffects: StoryFn<typeof ButtonComponent> = () => {
  return (
    <BaseBox display="flex" flexDirection="column" gap="spacing.7">
      <HoverEffectRow label='hoverEffect="razorsense" (variant="primary", color="neutral")'>
        {HOVER_EFFECT_SIZES.map((size) => (
          <ButtonComponent key={size} color="neutral" size={size} hoverEffect="razorsense">
            Ask Ray
          </ButtonComponent>
        ))}
      </HoverEffectRow>
      <HoverEffectRow label='hoverEffect="ray-investigate" (variant="secondary")'>
        {HOVER_EFFECT_SIZES.map((size) => (
          <ButtonComponent key={size} variant="secondary" size={size} hoverEffect="ray-investigate">
            Investigate
          </ButtonComponent>
        ))}
      </HoverEffectRow>
      <HeadingComponent size="small">
        Where they give way (the button keeps its own hover)
      </HeadingComponent>
      <HoverEffectRow label="Full width">
        <BaseBox display="flex" flexDirection="column" gap="spacing.3" width="100%">
          <ButtonComponent color="neutral" isFullWidth hoverEffect="razorsense">
            Ask Ray
          </ButtonComponent>
          <ButtonComponent variant="secondary" isFullWidth hoverEffect="ray-investigate">
            Investigate
          </ButtonComponent>
        </BaseBox>
      </HoverEffectRow>
      <HoverEffectRow label="Wider than 300px (stretched by its container): RazorSense's bands would crowd it">
        <BaseBox display="flex" flexDirection="column" width="400px">
          <ButtonComponent color="neutral" hoverEffect="razorsense">
            Ask Ray
          </ButtonComponent>
        </BaseBox>
      </HoverEffectRow>
      <HoverEffectRow label="In a ButtonGroup">
        <ButtonGroup variant="secondary">
          <ButtonComponent hoverEffect="ray-investigate">Investigate</ButtonComponent>
          <ButtonComponent>Dismiss</ButtonComponent>
        </ButtonGroup>
      </HoverEffectRow>
      <HoverEffectRow label="Icon only (Ray needs a label to widen)">
        <ButtonComponent
          variant="secondary"
          icon={CreditCardIcon}
          accessibilityLabel="Investigate"
          hoverEffect="ray-investigate"
        />
      </HoverEffectRow>
      <HoverEffectRow label="Stretched by its container (a flex column): Ray can't widen it">
        <BaseBox display="flex" flexDirection="column" width="240px">
          <ButtonComponent variant="secondary" hoverEffect="ray-investigate">
            Investigate
          </ButtonComponent>
        </BaseBox>
      </HoverEffectRow>
      <HoverEffectRow label="Right to left: Ray's hover is laid out left to right">
        <div dir="rtl">
          <ButtonComponent variant="secondary" hoverEffect="ray-investigate">
            Investigate
          </ButtonComponent>
        </div>
      </HoverEffectRow>
    </BaseBox>
  );
};
HoverEffects.storyName = 'Hover Effects';
HoverEffects.parameters = {
  controls: { disable: true },
  docs: {
    description: {
      story:
        '`hoverEffect` on web works only on two buttons: `razorsense` plays RazorSense on the neutral primary button (`variant="primary"`, `color="neutral"`); `ray-investigate` widens the default secondary button (`variant="secondary"`, `color="primary"`) for Ray, who searches with his magnifying glass. On any other button it turns itself off. Hover them, or tab through them: keyboard focus plays them too. Below them, the places they give way, where the button keeps its own hover (with a development warning).',
    },
  },
};

/** 24 rows, each with both hover effects: their canvases are made only near the pointer, at most 3 hovers holding theirs at once */
export const HoverEffectsOnManyButtons: StoryFn<typeof ButtonComponent> = () => {
  return (
    <BaseBox display="flex" flexDirection="column" gap="spacing.3">
      {Array.from({ length: 24 }, (_, i) => (
        <BaseBox
          key={i}
          display="flex"
          flexDirection="row"
          alignItems="center"
          gap="spacing.5"
          paddingY="spacing.2"
          borderBottomWidth="thin"
          borderBottomColor="surface.border.gray.muted"
        >
          <Box width="160px">
            <Text size="small">Payment #{1001 + i}</Text>
          </Box>
          <ButtonComponent variant="secondary" size="small" hoverEffect="ray-investigate">
            Investigate
          </ButtonComponent>
          <ButtonComponent color="neutral" size="small" hoverEffect="razorsense">
            Ask Ray
          </ButtonComponent>
        </BaseBox>
      ))}
    </BaseBox>
  );
};
HoverEffectsOnManyButtons.storyName = 'Hover Effects on Many Buttons';
HoverEffectsOnManyButtons.parameters = {
  controls: { disable: true },
  docs: {
    description: {
      story:
        'A table of 24 rows, each with both hover effects. A browser keeps only so many WebGL canvases on a page, so a hover makes its canvases only while the pointer is on or near its button, or it has keyboard focus: at most 3 hovers hold theirs at once (about 6–7 WebGL contexts in all, as each Ray held has his search film’s too), none at rest.',
    },
  },
};

export const ButtonRef: StoryFn<typeof ButtonComponent> = () => {
  const buttonRef = React.useRef<BladeElementRef>(null);

  return (
    <BaseBox gap="spacing.3" display="flex">
      <ButtonComponent ref={buttonRef}>Button</ButtonComponent>
      <ButtonComponent onClick={() => castWebType(buttonRef?.current)?.focus()}>
        Click to focus other button
      </ButtonComponent>
    </BaseBox>
  );
};

ButtonRef.storyName = 'Button Ref';
ButtonRef.parameters = {
  docs: {
    description: {
      story:
        'Button component exposes the `ref` prop. The `ref` exposes two methods `focus` & `scrollIntoView` which can be used to programatically control the DOM element',
    },
  },
};

export const AllVariantsAndSizes: StoryFn<typeof ButtonComponent> = () => {
  const variants: ButtonProps['variant'][] = ['primary', 'secondary', 'tertiary'];
  const sizes: ButtonProps['size'][] = ['xsmall', 'small', 'medium', 'large'];
  const colors: Array<{
    color: ButtonProps['color'];
    label: string;
    variants: ButtonProps['variant'][];
  }> = [
    { color: 'white', label: 'White', variants: ['primary', 'secondary', 'tertiary'] },
    { color: 'positive', label: 'Positive', variants: ['primary', 'secondary'] },
    { color: 'negative', label: 'Negative', variants: ['primary', 'secondary'] },
    { color: 'neutral', label: 'Neutral', variants: ['primary'] },
  ];

  return (
    <BaseBox display="flex" flexDirection="column" gap="spacing.7">
      {variants.map((variant) => (
        <BaseBox key={variant} display="flex" flexDirection="column" gap="spacing.4">
          <HeadingComponent size="medium" textTransform="capitalize">
            {variant}
          </HeadingComponent>
          {/* Default */}
          <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
            <Box width="60px">
              <Text size="small" color="surface.text.gray.muted">
                Default
              </Text>
            </Box>
            {sizes.map((size) => (
              <ButtonComponent key={size} variant={variant} size={size}>
                Pay Now
              </ButtonComponent>
            ))}
          </BaseBox>
          {/* Disabled */}
          <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
            <Box width="60px">
              <Text size="small" color="surface.text.gray.muted">
                Disabled
              </Text>
            </Box>
            {sizes.map((size) => (
              <ButtonComponent key={size} variant={variant} size={size} isDisabled>
                Pay Now
              </ButtonComponent>
            ))}
          </BaseBox>
          {/* Loading */}
          <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
            <Box width="60px">
              <Text size="small" color="surface.text.gray.muted">
                Loading
              </Text>
            </Box>
            {sizes.map((size) => (
              <ButtonComponent key={size} variant={variant} size={size} isLoading>
                Pay Now
              </ButtonComponent>
            ))}
          </BaseBox>
          {/* Icon Left */}
          <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
            <Box width="60px">
              <Text size="small" color="surface.text.gray.muted">
                Icon Left
              </Text>
            </Box>
            {sizes.map((size) => (
              <ButtonComponent
                key={size}
                variant={variant}
                size={size}
                icon={ArrowRightIcon}
                iconPosition="left"
              >
                Pay Now
              </ButtonComponent>
            ))}
          </BaseBox>
          {/* Icon Right */}
          <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
            <Box width="60px">
              <Text size="small" color="surface.text.gray.muted">
                Icon Right
              </Text>
            </Box>
            {sizes.map((size) => (
              <ButtonComponent
                key={size}
                variant={variant}
                size={size}
                icon={ArrowRightIcon}
                iconPosition="right"
              >
                Pay Now
              </ButtonComponent>
            ))}
          </BaseBox>
          {/* Icon only */}
          <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
            <Box width="60px">
              <Text size="small" color="surface.text.gray.muted">
                Icon Only
              </Text>
            </Box>
            {sizes.map((size) => (
              <ButtonComponent key={size} variant={variant} size={size} icon={UserIcon} />
            ))}
          </BaseBox>
          {/* Icon only loading */}
          <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
            <Box width="60px">
              <Text size="small" color="surface.text.gray.muted">
                Icon Only Loading
              </Text>
            </Box>
            {sizes.map((size) => (
              <ButtonComponent key={size} variant={variant} size={size} icon={UserIcon} isLoading />
            ))}
          </BaseBox>
          {/* Full width */}
          <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
            <Box width="60px">
              <Text size="small" color="surface.text.gray.muted">
                Full Width
              </Text>
            </Box>
            <BaseBox display="flex" flexDirection="column" gap="spacing.3" flex="1">
              {sizes.map((size) => (
                <ButtonComponent key={size} variant={variant} size={size} isFullWidth>
                  Pay Now
                </ButtonComponent>
              ))}
            </BaseBox>
          </BaseBox>
        </BaseBox>
      ))}

      {/* White, positive, negative and neutral color buttons */}
      {colors.map(({ color, label, variants: colorVariants }) => (
        <BaseBox
          key={color}
          display="flex"
          flexDirection="column"
          gap="spacing.4"
          padding={color === 'white' ? 'spacing.5' : undefined}
          backgroundColor={color === 'white' ? 'surface.background.primary.intense' : undefined}
          borderRadius={color === 'white' ? 'medium' : undefined}
        >
          <HeadingComponent
            size="medium"
            color={color === 'white' ? 'surface.text.staticWhite.normal' : undefined}
          >
            {label}
          </HeadingComponent>
          {colorVariants.map((variant) => (
            <BaseBox key={variant} display="flex" flexDirection="column" gap="spacing.3">
              <Text
                size="small"
                color={
                  color === 'white' ? 'surface.text.staticWhite.muted' : 'surface.text.gray.muted'
                }
                textTransform="capitalize"
              >
                {variant}
              </Text>
              {/* Default */}
              <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
                <Box width="60px">
                  <Text
                    size="small"
                    color={
                      color === 'white'
                        ? 'surface.text.staticWhite.muted'
                        : 'surface.text.gray.muted'
                    }
                  >
                    Default
                  </Text>
                </Box>
                {sizes.map((size) => (
                  <ButtonComponent key={size} variant={variant} color={color} size={size}>
                    Pay Now
                  </ButtonComponent>
                ))}
              </BaseBox>
              {/* Disabled */}
              <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
                <Box width="60px">
                  <Text
                    size="small"
                    color={
                      color === 'white'
                        ? 'surface.text.staticWhite.muted'
                        : 'surface.text.gray.muted'
                    }
                  >
                    Disabled
                  </Text>
                </Box>
                {sizes.map((size) => (
                  <ButtonComponent
                    key={size}
                    variant={variant}
                    color={color}
                    size={size}
                    isDisabled
                  >
                    Pay Now
                  </ButtonComponent>
                ))}
              </BaseBox>
              {/* Loading */}
              <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
                <Box width="60px">
                  <Text
                    size="small"
                    color={
                      color === 'white'
                        ? 'surface.text.staticWhite.muted'
                        : 'surface.text.gray.muted'
                    }
                  >
                    Loading
                  </Text>
                </Box>
                {sizes.map((size) => (
                  <ButtonComponent key={size} variant={variant} color={color} size={size} isLoading>
                    Pay Now
                  </ButtonComponent>
                ))}
              </BaseBox>
              {/* Icon Left */}
              <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
                <Box width="60px">
                  <Text
                    size="small"
                    color={
                      color === 'white'
                        ? 'surface.text.staticWhite.muted'
                        : 'surface.text.gray.muted'
                    }
                  >
                    Icon Left
                  </Text>
                </Box>
                {sizes.map((size) => (
                  <ButtonComponent
                    key={size}
                    variant={variant}
                    color={color}
                    size={size}
                    icon={ArrowRightIcon}
                    iconPosition="left"
                  >
                    Pay Now
                  </ButtonComponent>
                ))}
              </BaseBox>
              {/* Icon Right */}
              <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
                <Box width="60px">
                  <Text
                    size="small"
                    color={
                      color === 'white'
                        ? 'surface.text.staticWhite.muted'
                        : 'surface.text.gray.muted'
                    }
                  >
                    Icon Right
                  </Text>
                </Box>
                {sizes.map((size) => (
                  <ButtonComponent
                    key={size}
                    variant={variant}
                    color={color}
                    size={size}
                    icon={ArrowRightIcon}
                    iconPosition="right"
                  >
                    Pay Now
                  </ButtonComponent>
                ))}
              </BaseBox>
              {/* Icon only */}
              <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
                <Box width="60px">
                  <Text
                    size="small"
                    color={
                      color === 'white'
                        ? 'surface.text.staticWhite.muted'
                        : 'surface.text.gray.muted'
                    }
                  >
                    Icon Only
                  </Text>
                </Box>
                {sizes.map((size) => (
                  <ButtonComponent
                    key={size}
                    variant={variant}
                    color={color}
                    size={size}
                    icon={UserIcon}
                  />
                ))}
              </BaseBox>
              {/* Icon only loading */}
              <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
                <Box width="60px">
                  <Text
                    size="small"
                    color={
                      color === 'white'
                        ? 'surface.text.staticWhite.muted'
                        : 'surface.text.gray.muted'
                    }
                  >
                    Icon Only Loading
                  </Text>
                </Box>
                {sizes.map((size) => (
                  <ButtonComponent
                    key={size}
                    variant={variant}
                    color={color}
                    size={size}
                    icon={UserIcon}
                    isLoading
                  />
                ))}
              </BaseBox>
              {/* Full width */}
              <BaseBox display="flex" flexDirection="row" gap="spacing.5" alignItems="center">
                <Box width="60px">
                  <Text
                    size="small"
                    color={
                      color === 'white'
                        ? 'surface.text.staticWhite.muted'
                        : 'surface.text.gray.muted'
                    }
                  >
                    Full Width
                  </Text>
                </Box>
                <BaseBox display="flex" flexDirection="column" gap="spacing.3" flex="1">
                  {sizes.map((size) => (
                    <ButtonComponent
                      key={size}
                      variant={variant}
                      color={color}
                      size={size}
                      isFullWidth
                    >
                      Pay Now
                    </ButtonComponent>
                  ))}
                </BaseBox>
              </BaseBox>
            </BaseBox>
          ))}
        </BaseBox>
      ))}
    </BaseBox>
  );
};

AllVariantsAndSizes.storyName = 'All Variants & Sizes';
