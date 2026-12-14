import React from 'react';
import type { StoryFn, Meta } from '@storybook/react-vite';
import { KeyboardShortcut as KeyboardShortcutComponent } from '../KeyboardShortcut';
import type { KeyboardShortcutProps } from '../types';
import { Box } from '~components/Box';
import BaseBox from '~components/Box/BaseBox';
import { Text } from '~components/Typography';
import { Sandbox } from '~utils/storybook/Sandbox';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import { getStyledPropsArgTypes } from '~components/Box/BaseBox/storybookArgTypes';

const Page = (): React.ReactElement => {
  return (
    <StoryPageWrapper
      componentName="KeyboardShortcut"
      apiDecisionComponentName="Keycap"
      componentDescription="KeyboardShortcut shows a combo of keys as keycaps. Mac shows symbols side by side, for example ⌘ K. Windows shows words with a + between caps, for example Ctrl + K."
    >
      <Text size="large" weight="semibold">
        Usage
      </Text>
      <Sandbox>
        {`
        import { KeyboardShortcut } from '@razorpay/blade/components';

        function App() {
          return <KeyboardShortcut keys={['mod', 'k']} />
        }

        export default App;
        `}
      </Sandbox>
    </StoryPageWrapper>
  );
};

export default {
  title: 'Components/Keycap/KeyboardShortcut',
  component: KeyboardShortcutComponent,
  tags: ['autodocs'],
  argTypes: getStyledPropsArgTypes(),
  parameters: {
    docs: {
      page: Page,
    },
  },
} as Meta<KeyboardShortcutProps>;

const KeyboardShortcutTemplate: StoryFn<typeof KeyboardShortcutComponent> = (args) => (
  <KeyboardShortcutComponent {...args} />
);

export const Default = KeyboardShortcutTemplate.bind({});
Default.args = {
  keys: ['mod', 'k'],
  platform: 'auto',
  pressedKeys: [],
  size: 'medium',
  color: 'default',
};
Default.storyName = 'Default';

const sizes = ['xsmall', 'small', 'medium', 'large'] as const;
const combos = [
  ['mod', 'k'],
  ['mod', 'shift', 'z'],
  ['alt', 'enter'],
  ['ctrl', 'esc'],
];

const Row = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.ReactElement => (
  <Box display="flex" flexDirection="row" alignItems="center" gap="spacing.5">
    <Box width="120px">
      <Text size="small" color="surface.text.gray.muted">
        {label}
      </Text>
    </Box>
    {children}
  </Box>
);

const MacAndWindowsTemplate: StoryFn<typeof KeyboardShortcutComponent> = () => (
  <Box display="flex" flexDirection="column" gap="spacing.4">
    <Row label="">
      <Box width="140px">
        <Text size="small" weight="semibold">
          Mac
        </Text>
      </Box>
      <Text size="small" weight="semibold">
        Windows
      </Text>
    </Row>
    {combos.map((keys) => (
      <Row key={keys.join('+')} label={`[${keys.join(', ')}]`}>
        <Box width="140px">
          <KeyboardShortcutComponent keys={keys} platform="mac" />
        </Box>
        <KeyboardShortcutComponent keys={keys} platform="windows" />
      </Row>
    ))}
  </Box>
);

export const MacAndWindows = MacAndWindowsTemplate.bind({});
MacAndWindows.storyName = 'Mac and Windows';

const SizesTemplate: StoryFn<typeof KeyboardShortcutComponent> = () => (
  <Box display="flex" flexDirection="column" gap="spacing.4">
    {sizes.map((size) => (
      <Row key={size} label={size}>
        <Box width="140px">
          <KeyboardShortcutComponent keys={['mod', 'shift', 'k']} platform="mac" size={size} />
        </Box>
        <KeyboardShortcutComponent keys={['mod', 'shift', 'k']} platform="windows" size={size} />
      </Row>
    ))}
  </Box>
);

export const Sizes = SizesTemplate.bind({});
Sizes.storyName = 'Sizes, Mac and Windows';

const PressedTemplate: StoryFn<typeof KeyboardShortcutComponent> = () => {
  // Demo only: the product listens to keys and passes `pressedKeys`. Blade adds no key listeners.
  const [pressedKeys, setPressedKeys] = React.useState<string[]>([]);
  React.useEffect(() => {
    const getKeyName = (event: KeyboardEvent): string => {
      if (event.key === 'Meta' || event.key === 'Control') return 'mod';
      return event.key.toLowerCase();
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      const keyName = getKeyName(event);
      setPressedKeys((keys) => (keys.includes(keyName) ? keys : [...keys, keyName]));
    };
    const onKeyUp = (event: KeyboardEvent): void => {
      const keyName = getKeyName(event);
      setPressedKeys((keys) => keys.filter((key) => key !== keyName));
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  return (
    <Box display="flex" flexDirection="column" gap="spacing.4">
      <Row label="At rest">
        <Box width="140px">
          <KeyboardShortcutComponent keys={['mod', 'k']} platform="mac" />
        </Box>
        <KeyboardShortcutComponent keys={['mod', 'k']} platform="windows" />
      </Row>
      <Row label="mod pressed">
        <Box width="140px">
          <KeyboardShortcutComponent keys={['mod', 'k']} platform="mac" pressedKeys={['mod']} />
        </Box>
        <KeyboardShortcutComponent keys={['mod', 'k']} platform="windows" pressedKeys={['mod']} />
      </Row>
      <Row label="Both pressed">
        <Box width="140px">
          <KeyboardShortcutComponent
            keys={['mod', 'k']}
            platform="mac"
            pressedKeys={['mod', 'k']}
          />
        </Box>
        <KeyboardShortcutComponent
          keys={['mod', 'k']}
          platform="windows"
          pressedKeys={['mod', 'k']}
        />
      </Row>
      <Row label="Try it: press ⌘ K or Ctrl K">
        <KeyboardShortcutComponent keys={['mod', 'k']} pressedKeys={pressedKeys} size="large" />
      </Row>
    </Box>
  );
};

export const Pressed = PressedTemplate.bind({});
Pressed.storyName = 'Pressed';

const WhiteTemplate: StoryFn<typeof KeyboardShortcutComponent> = () => (
  <Box display="flex" flexDirection="column" gap="spacing.4" alignItems="flex-start">
    {(['mac', 'windows'] as const).map((platform) => (
      <BaseBox
        key={platform}
        display="flex"
        flexDirection="row"
        alignItems="center"
        gap="spacing.3"
        padding={['spacing.3', 'spacing.4']}
        borderRadius="medium"
        backgroundColor="popup.background.gray.intense"
      >
        <Text size="small" color="surface.text.staticWhite.normal">
          Search
        </Text>
        <KeyboardShortcutComponent
          keys={['mod', 'k']}
          platform={platform}
          size="small"
          color="white"
        />
        <KeyboardShortcutComponent
          keys={['mod', 'k']}
          platform={platform}
          size="small"
          color="white"
          pressedKeys={['k']}
        />
      </BaseBox>
    ))}
  </Box>
);

export const White = WhiteTemplate.bind({});
White.storyName = 'White, on a dark surface';
