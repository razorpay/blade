import LeafIcon from './';
import renderWithTheme from '~utils/testing/renderWithTheme.web';

describe('<LeafIcon />', () => {
  it('should render LeafIcon', () => {
    const { container } = renderWithTheme(
      <LeafIcon color="feedback.icon.neutral.intense" size="large" />,
    );
    expect(container).toMatchSnapshot();
  });
});
