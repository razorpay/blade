import React from 'react';
import { composeStories } from '@storybook/react-vite';
import * as planStories from './Plan.stories';
import { Box } from '~components/Box';
import { Heading } from '~components/Typography';

const allStories = Object.values(composeStories(planStories));

export const Plan = (): JSX.Element => {
  return (
    <Box display="flex" flexDirection="column" gap="spacing.4">
      {allStories.map((Story) => {
        return (
          <React.Fragment key={Story.storyName}>
            <Heading>{Story.storyName}</Heading>
            <Story />
          </React.Fragment>
        );
      })}
    </Box>
  );
};

export default {
  title: 'Components/KitchenSink/Plan',
  component: Plan,
  parameters: {
    // enable Chromatic's snapshotting only for kitchensink
    chromatic: { disableSnapshot: false },
    options: { showPanel: false },
  },
};
