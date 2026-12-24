import RabbitIcon from './';
import renderWithTheme from '~utils/testing/renderWithTheme.web';

describe('<RabbitIcon />', () => {
  it('should render RabbitIcon', () => {
    const { container } = renderWithTheme(
      <RabbitIcon color="feedback.icon.neutral.intense" size="large" />,
    );
    expect(container).toMatchSnapshot();
  });
});
