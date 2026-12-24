import RabbitIcon from '.';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

describe('<RabbitIcon />', () => {
  it('should render RabbitIcon', () => {
    const renderTree = renderWithTheme(
      <RabbitIcon color="feedback.icon.neutral.intense" size="large" />,
    ).toJSON();
    expect(renderTree).toMatchSnapshot();
  });
});
