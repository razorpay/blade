import React from 'react';
import { composeStories } from '@storybook/react-vite';
import * as questionnaireStories from './Questionnaire.stories';
import { Box } from '~components/Box';
import { Heading } from '~components/Typography';

const allStories = Object.values(composeStories(questionnaireStories));

export const Questionnaire = (): JSX.Element => {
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
  title: 'Components/KitchenSink/Questionnaire',
  component: Questionnaire,
  parameters: {
    // enable Chromatic's snapshotting only for kitchensink
    chromatic: { disableSnapshot: false },
    options: { showPanel: false },
  },
};
