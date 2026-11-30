import { KeyboardShortcut } from '../KeyboardShortcut';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';

const getCaps = (element: HTMLElement): HTMLElement[] =>
  Array.from(element.querySelectorAll('[data-blade-component="keycap"]'));

const getHiddenCaps = (element: HTMLElement): HTMLElement =>
  element.querySelector<HTMLElement>('[aria-hidden="true"]')!;

const mockNavigatorPlatform = (platform: string): void => {
  jest.spyOn(window.navigator, 'platform', 'get').mockReturnValue(platform);
};

describe('<KeyboardShortcut />', () => {
  afterEach(() => jest.restoreAllMocks());

  it('should render KeyboardShortcut with Mac and Windows labels', () => {
    const { container } = renderWithTheme(
      <>
        <KeyboardShortcut keys={['mod', 'k']} platform="mac" />
        <KeyboardShortcut keys={['mod', 'k']} platform="windows" />
      </>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should render Mac symbols without a separator', () => {
    const { getByTestId } = renderWithTheme(
      <KeyboardShortcut
        keys={['mod', 'alt', 'shift', 'ctrl', 'enter', 'esc', 'k']}
        platform="mac"
        testID="shortcut"
      />,
    );
    const caps = getCaps(getByTestId('shortcut'));
    expect(caps.map((cap) => cap.textContent)).toEqual(['⌘', '⌥', '⇧', '⌃', '↵', 'Esc', 'K']);
    expect(getHiddenCaps(getByTestId('shortcut'))).not.toHaveTextContent('+');
  });

  it('should render Windows words with a "+" between caps', () => {
    const { getByTestId } = renderWithTheme(
      <KeyboardShortcut
        keys={['mod', 'alt', 'shift', 'ctrl', 'enter', 'esc', 'PageUp']}
        platform="windows"
        testID="shortcut"
      />,
    );
    const caps = getCaps(getByTestId('shortcut'));
    expect(caps.map((cap) => cap.textContent)).toEqual([
      'Ctrl',
      'Alt',
      'Shift',
      'Ctrl',
      'Enter',
      'Esc',
      'PageUp',
    ]);
    expect(getHiddenCaps(getByTestId('shortcut'))).toHaveTextContent(
      'Ctrl+Alt+Shift+Ctrl+Enter+Esc+PageUp',
    );
  });

  it('should give one spoken label and hide the caps from screen readers', () => {
    const { getByText, getByTestId } = renderWithTheme(
      <>
        <KeyboardShortcut keys={['mod', 'k']} platform="mac" testID="mac" />
        <KeyboardShortcut keys={['mod', 'shift', 'z']} platform="windows" testID="windows" />
      </>,
    );
    expect(getByText('Command K')).toBeInTheDocument();
    expect(getByText('Control Shift Z')).toBeInTheDocument();
    expect(getByTestId('mac').tagName).toBe('KBD');
    expect(getByTestId('mac')).not.toHaveAttribute('aria-keyshortcuts');
    expect(getHiddenCaps(getByTestId('mac'))).toContainElement(getCaps(getByTestId('mac'))[0]);
  });

  it('should show pressed keys as pressed', () => {
    const { getByTestId } = renderWithTheme(
      <KeyboardShortcut keys={['mod', 'k']} pressedKeys={['K']} platform="mac" testID="shortcut" />,
    );
    const [modCap, kCap] = getCaps(getByTestId('shortcut'));
    // pressed face loses 1px of height: 19px instead of 20px
    expect(modCap.firstElementChild).toHaveStyle({ height: '20px' });
    expect(kCap.firstElementChild).toHaveStyle({ height: '19px' });
  });

  it('should detect Mac labels on Apple devices', () => {
    mockNavigatorPlatform('MacIntel');
    const { getByText } = renderWithTheme(<KeyboardShortcut keys={['mod', 'k']} />);
    expect(getByText('Command K')).toBeInTheDocument();
  });

  it('should detect Windows labels on other devices', () => {
    mockNavigatorPlatform('Win32');
    const { getByText } = renderWithTheme(<KeyboardShortcut keys={['mod', 'k']} />);
    expect(getByText('Control K')).toBeInTheDocument();
  });

  it('should not have accessibility violations', async () => {
    const { container } = renderWithTheme(<KeyboardShortcut keys={['mod', 'k']} />);
    await assertAccessible(container);
  });
});
