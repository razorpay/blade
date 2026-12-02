import type { StoryFn, Meta } from '@storybook/react-vite';
import { Keycap as KeycapComponent } from '../Keycap';
import type { KeycapProps } from '../types';
import { Box } from '~components/Box';
import BaseBox from '~components/Box/BaseBox';
import { Text } from '~components/Typography';
import { Sandbox } from '~utils/storybook/Sandbox';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import { getStyledPropsArgTypes } from '~components/Box/BaseBox/storybookArgTypes';

const Page = (): React.ReactElement => {
  return (
    <StoryPageWrapper
      componentName="Keycap"
      componentDescription="Keycap shows one keyboard key, for example K or Esc. Use KeyboardShortcut for a combo of keys with Mac and Windows labels."
    >
      <Text size="large" weight="semibold">
        Usage
      </Text>
      <Sandbox>
        {`
        import { Keycap, Text } from '@razorpay/blade/components';

        function App() {
          return (
            <Text>
              Press <Keycap>Esc</Keycap> to close
            </Text>
          )
        }

        export default App;
        `}
      </Sandbox>
    </StoryPageWrapper>
  );
};

export default {
  title: 'Components/Keycap/Keycap',
  component: KeycapComponent,
  tags: ['autodocs'],
  argTypes: getStyledPropsArgTypes(),
  parameters: {
    docs: {
      page: Page,
    },
  },
} as Meta<KeycapProps>;

const KeycapTemplate: StoryFn<typeof KeycapComponent> = (args) => <KeycapComponent {...args} />;

export const Default = KeycapTemplate.bind({});
Default.args = {
  children: 'K',
  size: 'medium',
  isPressed: false,
  color: 'default',
};
Default.storyName = 'Default';

const sizes = ['xsmall', 'small', 'medium', 'large'] as const;
const labels = ['K', '7', '⌘', '⇧', '⌥', '⌃', '↵', '⌫', '↑', '↓', '←', '→', 'Esc', 'Del'];

const SizesTemplate: StoryFn<typeof KeycapComponent> = () => (
  <Box display="flex" flexDirection="column" gap="spacing.5">
    {sizes.map((size) => (
      <Box key={size} display="flex" flexDirection="row" alignItems="flex-start" gap="spacing.5">
        <Box width="60px">
          <Text size="small" color="surface.text.gray.muted">
            {size}
          </Text>
        </Box>
        <Box display="flex" flexDirection="column" gap="spacing.3">
          {[false, true].map((isPressed) => (
            <Box
              key={String(isPressed)}
              display="flex"
              flexDirection="row"
              alignItems="center"
              gap="spacing.2"
            >
              {labels.map((label) => (
                <KeycapComponent key={label} size={size} isPressed={isPressed}>
                  {label}
                </KeycapComponent>
              ))}
            </Box>
          ))}
        </Box>
      </Box>
    ))}
  </Box>
);

export const Sizes = SizesTemplate.bind({});
Sizes.storyName = 'Sizes, at rest and pressed';

const WhiteTemplate: StoryFn<typeof KeycapComponent> = () => (
  <Box display="flex" flexDirection="row" gap="spacing.5">
    {[false, true].map((isPressed) => (
      <BaseBox
        key={String(isPressed)}
        display="flex"
        flexDirection="row"
        alignItems="center"
        gap="spacing.3"
        padding={['spacing.3', 'spacing.4']}
        borderRadius="medium"
        backgroundColor="popup.background.gray.intense"
      >
        <Text size="small" color="surface.text.staticWhite.normal">
          {isPressed ? 'Pressed' : 'At rest'}
        </Text>
        {sizes.map((size) => (
          <KeycapComponent key={size} size={size} color="white" isPressed={isPressed}>
            Esc
          </KeycapComponent>
        ))}
      </BaseBox>
    ))}
  </Box>
);

export const White = WhiteTemplate.bind({});
White.storyName = 'White, on a dark surface';

const InTextTemplate: StoryFn<typeof KeycapComponent> = () => (
  <Box display="flex" flexDirection="column" gap="spacing.3">
    <Text>
      Press <KeycapComponent>Esc</KeycapComponent> to close
    </Text>
    <Text size="small">
      Press <KeycapComponent size="small">Esc</KeycapComponent> to close
    </Text>
  </Box>
);

export const InText = InTextTemplate.bind({});
InText.storyName = 'In text';
