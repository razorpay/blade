import { Platform } from 'react-native';
import { KeyboardShortcut } from '../KeyboardShortcut';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

const originalOS = Platform.OS;

describe('<KeyboardShortcut />', () => {
  afterEach(() => {
    Platform.OS = originalOS;
  });

  it('should render KeyboardShortcut with Windows labels', () => {
    const { toJSON } = renderWithTheme(
      <KeyboardShortcut keys={['mod', 'shift', 'z']} platform="windows" />,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should use Mac labels on iOS', () => {
    Platform.OS = 'ios';
    const { getByTestId, getByText, queryByText } = renderWithTheme(
      <KeyboardShortcut keys={['mod', 'k']} testID="shortcut" />,
    );
    expect(getByText('⌘')).toBeTruthy();
    expect(queryByText('+')).toBeNull();
    expect(getByTestId('shortcut')).toHaveProp('accessibilityLabel', 'Command K');
    expect(getByTestId('shortcut')).toHaveProp('accessible', true);
  });

  it('should use Windows labels on Android', () => {
    Platform.OS = 'android';
    const { getByTestId, getByText, getAllByText } = renderWithTheme(
      <KeyboardShortcut keys={['mod', 'k']} testID="shortcut" />,
    );
    expect(getByText('Ctrl')).toBeTruthy();
    expect(getAllByText('+')).toHaveLength(1);
    expect(getByTestId('shortcut')).toHaveProp('accessibilityLabel', 'Control K');
  });

  it('should sort modifiers into the OS order', () => {
    Platform.OS = 'ios';
    const { getByTestId, rerender } = renderWithTheme(
      <KeyboardShortcut keys={['shift', 'mod', 'z']} testID="shortcut" />,
    );
    expect(getByTestId('shortcut')).toHaveProp('accessibilityLabel', 'Shift Command Z');
    rerender(
      <KeyboardShortcut keys={['shift', 'mod', 'z']} platform="windows" testID="shortcut" />,
    );
    expect(getByTestId('shortcut')).toHaveProp('accessibilityLabel', 'Control Shift Z');
  });
});
