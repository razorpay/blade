import React from 'react';
import { ActionList, ActionListItem } from '..';
import renderWithSSR from '~utils/testing/renderWithSSR.web';
import { Text } from '~components/Typography';

describe('<ActionListItem /> preview', () => {
  it('should render the preview on the server', () => {
    const { getByRole, getByText } = renderWithSSR(
      <ActionList>
        <ActionListItem title="Inter" value="inter" preview={<Text>Asha Studio</Text>} />
        <ActionListItem title="Roboto" value="roboto" />
      </ActionList>,
    );

    expect(getByText('Asha Studio')).toBeInTheDocument();
    expect(getByRole('menuitem', { name: 'Inter' })).toBeInTheDocument();
  });
});
