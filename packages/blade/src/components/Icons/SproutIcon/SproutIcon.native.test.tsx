import SproutIcon from '.';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

describe('<SproutIcon />', () => {
  it('should render SproutIcon', () => {
    const renderTree = renderWithTheme(
      <SproutIcon color="feedback.icon.neutral.intense" size="large" />,
    ).toJSON();
    expect(renderTree).toMatchSnapshot();
  });
});
