import React from 'react';
import { fireEvent } from '@testing-library/react-native';
import {
  ActionList,
  ActionListItem,
  ActionListItemAvatar,
  ActionListItemBadge,
  ActionListItemBadgeGroup,
  ActionListItemText,
} from '..';
import renderWithTheme from '~utils/testing/renderWithTheme.native';
import { Text } from '~components/Typography';

describe('<ActionListItem /> preview', () => {
  it('should hide the preview from screen readers and name the item by its title and description', () => {
    const onClick = jest.fn();
    const { getByText, queryByText, getByLabelText } = renderWithTheme(
      <ActionList>
        <ActionListItem
          title="Inter"
          description="Used for text"
          value="inter"
          preview={<Text>Asha Studio</Text>}
          onClick={onClick}
        />
        <ActionListItem title="Roboto" value="roboto" />
      </ActionList>,
    );

    expect(getByText('Asha Studio', { includeHiddenElements: true })).toBeTruthy();
    expect(queryByText('Asha Studio', { includeHiddenElements: false })).toBeNull();
    fireEvent.press(getByLabelText('Inter, Used for text'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should keep leading, badge and trailing text in the name of an item with preview', () => {
    const { getByLabelText } = renderWithTheme(
      <ActionList>
        <ActionListItem
          title="Inter"
          description="Used for text"
          value="inter"
          preview={<Text>Asha Studio</Text>}
          titleSuffix={<ActionListItemBadge>New</ActionListItemBadge>}
          trailing={<ActionListItemText>14 styles</ActionListItemText>}
        />
        <ActionListItem
          title="Roboto"
          value="roboto"
          preview={<Text>Asha Studio</Text>}
          leading={<ActionListItemAvatar name="Google" />}
          titleSuffix={
            <ActionListItemBadgeGroup>
              <ActionListItemBadge>Popular</ActionListItemBadge>
              <ActionListItemBadge>Free</ActionListItemBadge>
            </ActionListItemBadgeGroup>
          }
        />
      </ActionList>,
    );

    expect(getByLabelText('Inter, New, Used for text, 14 styles')).toBeTruthy();
    expect(getByLabelText('Google, Roboto, Popular Free')).toBeTruthy();
  });

  it.each([false, null, undefined, ''])('should treat preview={%p} as no preview', (preview) => {
    const { toJSON: plain } = renderWithTheme(
      <ActionList>
        <ActionListItem title="Inter" value="inter" />
        <ActionListItem title="Roboto" value="roboto" />
      </ActionList>,
    );
    const { toJSON: empty } = renderWithTheme(
      <ActionList>
        <ActionListItem title="Inter" value="inter" preview={preview} />
        <ActionListItem title="Roboto" value="roboto" />
      </ActionList>,
    );

    // The list keeps the props it was given in `data`; only what it draws should match
    const getDrawnTree = (tree: unknown): string =>
      JSON.stringify(tree, (key, value) => (key === 'data' ? undefined : value));
    expect(getDrawnTree(empty())).toBe(getDrawnTree(plain()));
  });

  it('should not set an explicit name on items without preview', () => {
    const { getByText, queryByLabelText } = renderWithTheme(
      <ActionList>
        <ActionListItem title="Inter" value="inter" />
        <ActionListItem title="Roboto" value="roboto" />
      </ActionList>,
    );

    expect(getByText('Inter')).toBeTruthy();
    expect(queryByLabelText('Inter')).toBeNull();
  });
});
