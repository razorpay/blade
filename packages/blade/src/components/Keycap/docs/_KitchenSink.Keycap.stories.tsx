import { composeStories } from '@storybook/react-vite';
import * as keycapStories from './Keycap.stories';
import * as keyboardShortcutStories from './KeyboardShortcut.stories';
import { Box } from '~components/Box';
import { Heading } from '~components/Typography';

const allStories = [
  ...Object.values(composeStories(keycapStories)),
  ...Object.values(composeStories(keyboardShortcutStories)),
];

export const Keycap = (): JSX.Element => {
  return (
    <Box display="flex" flexDirection="column" gap="spacing.4">
      {allStories.map((Story) => {
        return (
          <>
            <Heading>{Story.storyName}</Heading>
            <Story />
          </>
        );
      })}
    </Box>
  );
};

export default {
  title: 'Components/KitchenSink/Keycap',
  component: Keycap,
  parameters: {
    // enable Chromatic's snapshots only for kitchen sink
    chromatic: { disableSnapshot: false },
    options: { showPanel: false },
  },
};
