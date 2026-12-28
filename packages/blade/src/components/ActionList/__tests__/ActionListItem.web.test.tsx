import React from 'react';
import userEvents from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { ActionList, ActionListItem, ActionListItemIcon } from '..';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';
import { Dropdown, DropdownOverlay } from '~components/Dropdown';
import { SelectInput } from '~components/Input/DropdownInputTriggers';
import { CheckIcon } from '~components/Icons';
import { Text } from '~components/Typography';

describe('<ActionListItem /> preview', () => {
  it('should draw the preview above the title and keep the title as the accessible name', () => {
    const { getByText, getByRole } = renderWithTheme(
      <ActionList>
        <ActionListItem
          title="Inter"
          value="inter"
          preview={<Text>Asha Studio</Text>}
          trailing={<ActionListItemIcon icon={CheckIcon} />}
        />
        <ActionListItem title="Roboto" value="roboto" />
      </ActionList>,
    );

    const preview = getByText('Asha Studio');
    const title = getByText('Inter');
    expect(preview.closest('[aria-hidden="true"]')).toBeInTheDocument();
    expect(preview.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(getByRole('menuitem', { name: 'Inter' })).toBeInTheDocument();
  });

  it('should keep description in the accessible name', () => {
    const { getByRole } = renderWithTheme(
      <ActionList>
        <ActionListItem
          title="Inter"
          description="No preview"
          value="inter"
          preview={<Text>Asha Studio</Text>}
        />
        <ActionListItem title="Roboto" value="roboto" />
      </ActionList>,
    );

    expect(getByRole('menuitem', { name: /^Inter\s*No preview$/ })).toBeInTheDocument();
  });

  it.each([false, null, undefined, ''])('should treat preview={%p} as no preview', (preview) => {
    const { container: plain } = renderWithTheme(
      <ActionList>
        <ActionListItem title="Inter" value="inter" description="Sans" />
        <ActionListItem title="Roboto" value="roboto" />
      </ActionList>,
    );
    const { container: empty } = renderWithTheme(
      <ActionList>
        <ActionListItem title="Inter" value="inter" description="Sans" preview={preview} />
        <ActionListItem title="Roboto" value="roboto" />
      </ActionList>,
    );

    expect(empty.innerHTML).toBe(plain.innerHTML);
    expect(plain.querySelector('[aria-hidden]')).not.toBeInTheDocument();
  });

  it('should select, search and navigate by title inside a SelectInput', async () => {
    const user = userEvents.setup();
    const onChange = jest.fn();
    const { getByRole } = renderWithTheme(
      <Dropdown>
        <SelectInput label="Font" name="font" onChange={onChange} />
        <DropdownOverlay>
          <ActionList>
            <ActionListItem title="Inter" value="inter" preview={<Text>Asha Studio</Text>} />
            <ActionListItem title="Roboto" value="roboto" preview={<Text>Asha Studio</Text>} />
          </ActionList>
        </DropdownOverlay>
      </Dropdown>,
    );

    const selectInput = getByRole('combobox', { name: 'Font' });
    await user.click(selectInput);
    await waitFor(() => expect(screen.getByRole('listbox')).toBeVisible());
    await assertAccessible(screen.getByRole('listbox'));

    await user.keyboard('r');
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({ name: 'font', values: ['roboto'] });
    expect(within(selectInput).getByText('Roboto')).toBeInTheDocument();

    await user.click(selectInput);
    await user.click(screen.getByRole('option', { name: 'Inter' }));
    expect(onChange).toHaveBeenLastCalledWith({ name: 'font', values: ['inter'] });
  });

  it('should throw when used in a virtualized ActionList', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation();

    expect(() =>
      renderWithTheme(
        <ActionList isVirtualized>
          <ActionListItem title="Inter" value="inter" preview={<Text>Asha Studio</Text>} />
          <ActionListItem title="Roboto" value="roboto" />
        </ActionList>,
      ),
    ).toThrow('preview is not supported when isVirtualized is set on ActionList');

    consoleError.mockRestore();
  });
});
