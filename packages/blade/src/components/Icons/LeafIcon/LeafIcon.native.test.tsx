import LeafIcon from '.';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

describe('<LeafIcon />', () => {
  it('should render LeafIcon', () => {
    const renderTree = renderWithTheme(
      <LeafIcon color="feedback.icon.neutral.intense" size="large" />,
    ).toJSON();
    expect(renderTree).toMatchSnapshot();
  });
});
