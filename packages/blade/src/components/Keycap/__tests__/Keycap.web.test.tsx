import { Keycap } from '../Keycap';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';
import { bladeTheme } from '~tokens/theme';

beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
afterAll(() => jest.restoreAllMocks());

const getFace = (element: HTMLElement): HTMLElement => element.firstElementChild as HTMLElement;
const getLabel = (element: HTMLElement): HTMLElement =>
  getFace(element).firstElementChild as HTMLElement;

describe('<Keycap />', () => {
  it('should render Keycap with default props', () => {
    const { container } = renderWithTheme(<Keycap>K</Keycap>);
    expect(container).toMatchSnapshot();
  });

  it('should render pressed white Keycap', () => {
    const { container } = renderWithTheme(
      <Keycap color="white" isPressed>
        Esc
      </Keycap>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should render a kbd element with the label', () => {
    const { getByTestId } = renderWithTheme(<Keycap testID="keycap">Esc</Keycap>);
    const keycap = getByTestId('keycap');
    expect(keycap.tagName).toBe('KBD');
    expect(keycap).toHaveTextContent('Esc');
  });

  it('should render the height of each size', () => {
    const heights = { xsmall: '14px', small: '16px', medium: '20px', large: '24px' } as const;
    (Object.keys(heights) as (keyof typeof heights)[]).forEach((size) => {
      const { getByTestId } = renderWithTheme(
        <Keycap size={size} testID={`keycap-${size}`}>
          K
        </Keycap>,
      );
      const keycap = getByTestId(`keycap-${size}`);
      expect(keycap).toHaveStyle({ height: heights[size] });
      // a single character gives a square cap
      expect(getFace(keycap)).toHaveStyle({ minWidth: heights[size], height: heights[size] });
    });
  });

  it('should sink the key and show the full label colour when pressed', () => {
    const { getByTestId } = renderWithTheme(
      <>
        <Keycap testID="rest">K</Keycap>
        <Keycap testID="pressed" isPressed>
          K
        </Keycap>
      </>,
    );
    const colors = bladeTheme.colors.onLight.surface.text.gray;

    // rest: 2px bottom edge (border.width.thicker), muted label
    expect(getFace(getByTestId('rest'))).toHaveStyle({
      height: '20px',
      borderBottomWidth: '2px',
    });
    expect(getLabel(getByTestId('rest'))).toHaveStyle({ color: colors.muted });

    // pressed: 1px bottom edge (border.width.thin), 1px lower top, normal label
    expect(getFace(getByTestId('pressed'))).toHaveStyle({
      height: '19px',
      borderBottomWidth: '1px',
    });
    expect(getLabel(getByTestId('pressed'))).toHaveStyle({ color: colors.normal });
  });

  it('should render a single symbol key exactly as wide as it is tall', () => {
    const heights = { xsmall: '14px', small: '16px', medium: '20px', large: '24px' } as const;
    (Object.keys(heights) as (keyof typeof heights)[]).forEach((size) => {
      const { getByTestId } = renderWithTheme(
        <Keycap size={size} testID={`symbol-${size}`}>
          ⌘
        </Keycap>,
      );
      expect(getFace(getByTestId(`symbol-${size}`))).toHaveStyle({
        width: heights[size],
        height: heights[size],
        paddingLeft: '0px',
        paddingRight: '0px',
      });
    });
  });

  it('should draw key symbols in the system font and centre labels optically', () => {
    const { getByTestId } = renderWithTheme(
      <>
        <Keycap testID="letter">K</Keycap>
        <Keycap testID="symbol">⌘</Keycap>
      </>,
    );
    // medium: both use fontSize 75 (12px); letters move down 1px, ⌘ moves up 0.5px
    expect(getLabel(getByTestId('letter'))).toHaveStyle({
      fontSize: '0.75rem',
      transform: 'translateY(1px)',
    });
    expect(getLabel(getByTestId('letter')).style.fontFamily).toBe('');
    expect(getLabel(getByTestId('symbol'))).toHaveStyle({
      fontSize: '0.75rem',
      transform: 'translateY(-0.5px)',
    });
    expect(getLabel(getByTestId('symbol')).style.fontFamily).toContain('-apple-system');
  });

  it('should show a subtle white label at rest and a normal white label when pressed', () => {
    const { getByTestId } = renderWithTheme(
      <>
        <Keycap testID="rest" color="white">
          K
        </Keycap>
        <Keycap testID="pressed" color="white" isPressed>
          K
        </Keycap>
      </>,
    );
    const colors = bladeTheme.colors.onLight.surface.text.staticWhite;
    expect(getLabel(getByTestId('rest'))).toHaveStyle({ color: colors.subtle });
    expect(getLabel(getByTestId('pressed'))).toHaveStyle({ color: colors.normal });
  });

  it('should throw an error when no children are passed', () => {
    // @ts-expect-error testing the failure case when there is no children
    expect(() => renderWithTheme(<Keycap />)).toThrow(
      '[Blade: Keycap]: Text as children is required for Keycap.',
    );
  });

  it('should accept testID and data-analytics attributes', () => {
    const { getByTestId } = renderWithTheme(
      <Keycap testID="keycap" data-analytics-name="search-key">
        K
      </Keycap>,
    );
    expect(getByTestId('keycap')).toHaveAttribute('data-analytics-name', 'search-key');
  });

  it('should not have accessibility violations', async () => {
    const { container } = renderWithTheme(<Keycap>Esc</Keycap>);
    await assertAccessible(container);
  });
});
