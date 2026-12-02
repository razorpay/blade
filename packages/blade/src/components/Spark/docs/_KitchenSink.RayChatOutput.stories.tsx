import { composeStories } from '@storybook/react-vite';
import * as rayChatOutput from './RayChatOutput.stories';
import { Box } from '~components/Box';
import { Heading } from '~components/Typography';

// In RazorSense Chat is left out: its WebGL canvas animates, so a snapshot of it isn't stable.
const allStories = Object.values(composeStories(rayChatOutput)).filter(
  (Story) => Story.storyName !== rayChatOutput.InRazorSenseChat.storyName,
);

export const RayChatOutput = (): JSX.Element => {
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
  title: 'Components/KitchenSink/RayChatOutput',
  component: RayChatOutput,
  parameters: {
    // enable Chromatic's snapshots only for kitchen sink
    chromatic: { disableSnapshot: false },
    options: { showPanel: false },
  },
};
