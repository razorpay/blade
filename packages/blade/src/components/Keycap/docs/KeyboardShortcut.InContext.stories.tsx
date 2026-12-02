import React from 'react';
import type { StoryFn, Meta } from '@storybook/react-vite';
import { KeyboardShortcut } from '../KeyboardShortcut';
import type { KeyboardShortcutProps } from '../types';
import { Toast } from '~components/Toast/Toast';
import { Box } from '~components/Box';
import BaseBox from '~components/Box/BaseBox';
import { Button } from '~components/Button';
import { Card, CardBody } from '~components/Card';
import { Divider } from '~components/Divider';
import { Menu, MenuItem, MenuOverlay } from '~components/Menu';
import { Popover } from '~components/Popover';
import { TextInput } from '~components/Input/TextInput';
import { Heading, Text } from '~components/Typography';
import { SearchIcon, FileTextIcon, HomeIcon, SettingsIcon } from '~components/Icons';

type Platform = NonNullable<KeyboardShortcutProps['platform']>;
const platforms: Exclude<Platform, 'auto'>[] = ['mac', 'windows'];

export default {
  title: 'Components/Keycap/In Context',
  component: KeyboardShortcut,
  parameters: {
    options: { showPanel: false },
  },
} as Meta<KeyboardShortcutProps>;

/**
 * One surface: a title, the size used and why, whether the Blade slot takes a node,
 * then the Mac and Windows rendering side by side.
 */
const Surface = ({
  title,
  size,
  slot,
  minHeight,
  children,
}: {
  title: string;
  size: string;
  slot: string;
  minHeight?: string;
  children: (platform: Exclude<Platform, 'auto'>) => React.ReactElement;
}): React.ReactElement => (
  <Box display="flex" flexDirection="column" gap="spacing.3" testID="context-surface">
    <Heading size="small">{title}</Heading>
    <Text size="small" color="surface.text.gray.muted">
      Size: {size}
    </Text>
    <Text size="small" color="surface.text.gray.muted">
      Slot: {slot}
    </Text>
    <Box display="flex" flexDirection="row" gap="spacing.8" flexWrap="wrap">
      {platforms.map((platform) => (
        <Box
          key={platform}
          display="flex"
          flexDirection="column"
          gap="spacing.3"
          width="420px"
          minHeight={minHeight}
        >
          <Text size="small" weight="semibold">
            {platform === 'mac' ? 'Mac' : 'Windows'}
          </Text>
          {children(platform)}
        </Box>
      ))}
    </Box>
  </Box>
);

// 1. SideKick-style ask bar
const AskBar = (): React.ReactElement => (
  <Surface
    title="Ask bar"
    size="medium (20px) in a large TextInput, the same as the SideKick ask bar today"
    slot="TextInput trailing takes a React element, so the shortcut goes in directly"
  >
    {(platform) => (
      <TextInput
        accessibilityLabel="Ask Ray"
        size="large"
        placeholder="Ask Ray anything"
        leading={SearchIcon}
        trailing={
          <Box display="flex" flexDirection="row" alignItems="center" gap="spacing.3">
            <Box display="flex" flexDirection="row" alignItems="center" gap="spacing.2">
              <KeyboardShortcut keys={['tab']} platform={platform} />
              <Text size="small" color="surface.text.gray.muted">
                to accept
              </Text>
            </Box>
            <KeyboardShortcut keys={['mod', 'k']} platform={platform} />
          </Box>
        }
      />
    )}
  </Surface>
);

// 2. Menu with shortcuts in the trailing slot
const menuItems = [
  { title: 'Copy', keys: ['mod', 'c'] },
  { title: 'Paste', keys: ['mod', 'v'] },
  { title: 'Undo', keys: ['mod', 'z'] },
  { title: 'Redo', keys: ['shift', 'mod', 'z'] },
];

const EditMenu = (): React.ReactElement => (
  <Surface
    title="Menu"
    size="small (16px), next to 14px item text"
    slot="MenuItem trailing takes any node. Redo is given as ['shift', 'mod', 'z'] and shows in the OS order: ⇧ ⌘ Z on Mac, Ctrl + Shift + Z on Windows"
    minHeight="260px"
  >
    {(platform) => (
      <Box alignSelf="flex-start">
        <Menu isOpen openInteraction="click">
          <Button variant="secondary" size="small">
            Edit
          </Button>
          <MenuOverlay>
            {menuItems.map((item) => (
              <MenuItem
                key={item.title}
                title={item.title}
                trailing={<KeyboardShortcut keys={item.keys} platform={platform} size="small" />}
              />
            ))}
            <MenuItem
              title="Delete"
              color="negative"
              trailing={<KeyboardShortcut keys={['delete']} platform={platform} size="small" />}
            />
          </MenuOverlay>
        </Menu>
      </Box>
    )}
  </Surface>
);

// 3. Toast
const ToastWithShortcut = (): React.ReactElement => (
  <Surface
    title="Toast"
    size="small (16px), white, inside 12px Toast text"
    slot="Toast content takes a node. Shown here as a static Toast (the internal component), so it stays on screen"
  >
    {(platform) => (
      <Box width="360px">
        <Toast
          isVisible
          id={`toast-${platform}`}
          color="neutral"
          content={
            <>
              Payment link copied. Press{' '}
              <KeyboardShortcut
                keys={['mod', 'z']}
                platform={platform}
                size="small"
                color="white"
              />{' '}
              to undo
            </>
          }
        />
      </Box>
    )}
  </Surface>
);

// 4. Tooltip look
const TooltipLook = (): React.ReactElement => (
  <Surface
    title="Tooltip (look only)"
    size="small (16px), white"
    slot="Tooltip content takes only a string today, so this is a box with the Tooltip background. Needs a Tooltip change"
  >
    {(platform) => (
      <BaseBox
        display="flex"
        flexDirection="row"
        alignItems="center"
        alignSelf="flex-start"
        gap="spacing.3"
        padding={['spacing.3', 'spacing.4']}
        borderRadius="medium"
        backgroundColor="popup.background.gray.intense"
      >
        <Text size="small" color="surface.text.staticWhite.normal">
          Search
        </Text>
        <KeyboardShortcut keys={['mod', 'k']} platform={platform} size="small" color="white" />
      </BaseBox>
    )}
  </Surface>
);

// 5. Button with a shortcut hint, in a Card footer row
const CardWithSave = (): React.ReactElement => (
  <Surface
    title="Button in a Card footer"
    size="small (16px), next to a medium Button"
    slot="Button children take only a string, and CardFooter actions take button props only, so the hint sits next to the Button in a footer row inside CardBody"
  >
    {(platform) => (
      <Card>
        <CardBody>
          <Box display="flex" flexDirection="column" gap="spacing.4">
            <Text>Edit the payment page title and description.</Text>
            <Divider />
            <Box
              display="flex"
              flexDirection="row"
              justifyContent="flex-end"
              alignItems="center"
              gap="spacing.3"
            >
              <Button variant="secondary">Cancel</Button>
              <KeyboardShortcut keys={['mod', 's']} platform={platform} size="small" />
              <Button>Save</Button>
            </Box>
          </Box>
        </CardBody>
      </Card>
    )}
  </Surface>
);

// 6. List rows with a shortcut on the right
const navRows = [
  { title: 'Home', icon: HomeIcon, keys: ['mod', '1'] },
  { title: 'Payment pages', icon: FileTextIcon, keys: ['mod', '2'] },
  { title: 'Settings', icon: SettingsIcon, keys: ['mod', ','] },
];

const NavList = (): React.ReactElement => (
  <Surface
    title="Navigation list rows"
    size="xsmall (14px), so the rows stay calm"
    slot="Rows built with Box and Text. SideNavLink titleSuffix takes an element, but its trailing slot shows only on hover, so SideNav is not used here"
  >
    {(platform) => (
      <Box display="flex" flexDirection="column">
        {navRows.map(({ title, icon: Icon, keys }) => (
          <Box
            key={title}
            display="flex"
            flexDirection="row"
            alignItems="center"
            gap="spacing.3"
            paddingX="spacing.4"
            paddingY="spacing.3"
            borderRadius="medium"
            backgroundColor={title === 'Home' ? 'surface.background.gray.moderate' : 'transparent'}
          >
            <Icon size="medium" color="surface.icon.gray.subtle" />
            <Box flex="1">
              <Text size="medium">{title}</Text>
            </Box>
            <KeyboardShortcut keys={keys} platform={platform} size="xsmall" />
          </Box>
        ))}
      </Box>
    )}
  </Surface>
);

// 7. Body text
const BodyText = (): React.ReactElement => (
  <Surface
    title="Body text"
    size="small (16px) in 14px text, so the line height does not grow"
    slot="Text children take any node"
  >
    {(platform) => (
      <Text>
        Press <KeyboardShortcut keys={['mod', 'k']} platform={platform} size="small" /> to search.
      </Text>
    )}
  </Surface>
);

// 8. Search Popover with key hints in the footer
const SearchPopover = (): React.ReactElement => (
  <Surface
    title="Search Popover"
    size="xsmall (14px), inside 12px hint text"
    slot="Popover content and footer take nodes"
    minHeight="240px"
  >
    {(platform) => (
      <Box alignSelf="flex-start">
        <Popover
          isOpen
          placement="bottom-start"
          title="Recent"
          content={
            <Box display="flex" flexDirection="column" gap="spacing.3">
              <Text>Payment link for Diwali sale</Text>
              <Text>Refund for order 1042</Text>
            </Box>
          }
          footer={
            <Box
              display="flex"
              flexDirection="row"
              alignItems="center"
              gap="spacing.2"
              flexWrap="wrap"
            >
              <KeyboardShortcut keys={['up']} platform={platform} size="xsmall" />
              <KeyboardShortcut keys={['down']} platform={platform} size="xsmall" />
              <Text size="small" color="surface.text.gray.muted">
                to move,
              </Text>
              <KeyboardShortcut keys={['enter']} platform={platform} size="xsmall" />
              <Text size="small" color="surface.text.gray.muted">
                to open,
              </Text>
              <KeyboardShortcut keys={['esc']} platform={platform} size="xsmall" />
              <Text size="small" color="surface.text.gray.muted">
                to close
              </Text>
            </Box>
          }
        >
          <Button variant="secondary" size="small" icon={SearchIcon}>
            Search
          </Button>
        </Popover>
      </Box>
    )}
  </Surface>
);

const surfaces = [
  AskBar,
  EditMenu,
  ToastWithShortcut,
  TooltipLook,
  CardWithSave,
  NavList,
  BodyText,
  SearchPopover,
];

export const AskBarStory: StoryFn = () => <AskBar />;
AskBarStory.storyName = 'Ask bar';

export const MenuStory: StoryFn = () => <EditMenu />;
MenuStory.storyName = 'Menu';

export const ToastStory: StoryFn = () => <ToastWithShortcut />;
ToastStory.storyName = 'Toast';

export const TooltipStory: StoryFn = () => <TooltipLook />;
TooltipStory.storyName = 'Tooltip look';

export const CardStory: StoryFn = () => <CardWithSave />;
CardStory.storyName = 'Button in a Card';

export const NavListStory: StoryFn = () => <NavList />;
NavListStory.storyName = 'Navigation list';

export const BodyTextStory: StoryFn = () => <BodyText />;
BodyTextStory.storyName = 'Body text';

export const PopoverStory: StoryFn = () => <SearchPopover />;
PopoverStory.storyName = 'Search Popover';

export const AllSurfaces: StoryFn = () => (
  <Box display="flex" flexDirection="column" gap="spacing.9">
    {surfaces.map((SurfaceComponent) => (
      <SurfaceComponent key={SurfaceComponent.name} />
    ))}
  </Box>
);
AllSurfaces.storyName = 'All surfaces';
