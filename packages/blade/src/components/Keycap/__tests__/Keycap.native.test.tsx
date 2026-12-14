import { StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import type { ReactTestInstance } from 'react-test-renderer';
import { Keycap } from '../Keycap';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
afterAll(() => jest.restoreAllMocks());

// `react-native-reanimated` is mocked in jest-setup.native.js
const mockUseReducedMotion = useReducedMotion as jest.MockedFunction<typeof useReducedMotion>;

const getFaceStyle = (keycap: ReactTestInstance): Record<string, unknown> =>
  StyleSheet.flatten(
    keycap.findAll((node) => typeof node.type === 'string' && node !== keycap)[0].props.style,
  );

describe('<Keycap />', () => {
  afterEach(() => mockUseReducedMotion.mockReturnValue(false));

  it('should render Keycap with default props', () => {
    const { toJSON } = renderWithTheme(<Keycap>K</Keycap>);
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render pressed white Keycap', () => {
    const { toJSON } = renderWithTheme(
      <Keycap color="white" size="large" isPressed>
        Esc
      </Keycap>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should sink the key when pressed', () => {
    const { getByTestId } = renderWithTheme(
      <Keycap testID="keycap" isPressed>
        K
      </Keycap>,
    );
    expect(getFaceStyle(getByTestId('keycap'))).toMatchObject({
      height: 19,
      borderBottomWidth: 1,
    });
  });

  it('should keep the key shape when pressed with reduced motion', () => {
    mockUseReducedMotion.mockReturnValue(true);
    const { getByTestId } = renderWithTheme(
      <Keycap testID="keycap" isPressed>
        K
      </Keycap>,
    );
    expect(getFaceStyle(getByTestId('keycap'))).toMatchObject({
      height: 20,
      borderBottomWidth: 2,
    });
  });

  it('should move the label down by the optical offset', () => {
    const { getByText } = renderWithTheme(<Keycap>K</Keycap>);
    // medium letter offset is 1px
    expect(StyleSheet.flatten(getByText('K').props.style)).toMatchObject({
      transform: [{ translateY: 1 }],
    });
  });

  it('should draw key symbols in the system font', () => {
    const { getByText } = renderWithTheme(<Keycap>⌘</Keycap>);
    expect(StyleSheet.flatten(getByText('⌘').props.style)).toMatchObject({ fontFamily: 'System' });
  });

  it('should render a single symbol key as a square', () => {
    const { getByTestId } = renderWithTheme(<Keycap testID="keycap">⌘</Keycap>);
    expect(getFaceStyle(getByTestId('keycap'))).toMatchObject({ width: 20, height: 20 });
  });

  it('should accept testID', () => {
    const { getByTestId } = renderWithTheme(<Keycap testID="keycap">K</Keycap>);
    expect(getByTestId('keycap')).toBeTruthy();
  });
});
