import { SideNavTrailingExample } from './SideNavExample';
import renderWithTheme from '~utils/testing/renderWithTheme';

// These tests are in their own file since the mocks below apply to every test in a file

jest.mock('~utils/useIsMobile', () => ({ useIsMobile: (): boolean => true }));

// SideNav on mobile renders inside Drawer, and Drawer does not render in jsdom.
// The Drawer parts are replaced with plain containers so the items inside them can be checked
jest.mock('~components/Drawer', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
  const mockReact = require('react');
  const MockContainer = ({ children }: { children?: React.ReactNode }): React.ReactElement =>
    mockReact.createElement('div', null, children);
  return { Drawer: MockContainer, DrawerBody: MockContainer, DrawerHeader: (): null => null };
});

const noop = (): void => undefined;

describe('SideNav on mobile', () => {
  test('should keep trailing when isExpanded is false', () => {
    const { container, getByRole } = renderWithTheme(
      <SideNavTrailingExample isOpen={true} onDismiss={noop} isExpanded={false} />,
    );

    // SideNav on mobile always shows full items. Collapsing to icons is only for desktop
    expect(container.querySelector('.collapsed')).toBeNull();
    // getByRole only finds what is in the accessibility tree, so this fails when trailing is display none
    const trailingAction = getByRole('button', { name: 'Unpin Links' });
    expect(trailingAction).toBeVisible();
    expect(trailingAction.parentElement).not.toHaveStyle('display: none');
  });
});
