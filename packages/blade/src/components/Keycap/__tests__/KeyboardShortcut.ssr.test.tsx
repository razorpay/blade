import { KeyboardShortcut } from '../KeyboardShortcut';
import renderWithSSR from '~utils/testing/renderWithSSR.web';

// Act as a Mac in the browser
jest.mock('../keyboardShortcutUtils', () => ({
  ...jest.requireActual('../keyboardShortcutUtils'),
  isApplePlatform: () => true,
}));

describe('<KeyboardShortcut />', () => {
  it('should render Windows labels on server and Mac labels after hydration on a Mac', () => {
    // renderWithSSR snapshots the server HTML and fails on any hydration mismatch
    const { container, getByText } = renderWithSSR(<KeyboardShortcut keys={['mod', 'k']} />);
    expect(getByText('Command K')).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });
});
