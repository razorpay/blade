import SproutIcon from './';
import renderWithTheme from '~utils/testing/renderWithTheme.web';

describe('<SproutIcon />', () => {
  it('should render SproutIcon', () => {
    const { container } = renderWithTheme(
      <SproutIcon color="feedback.icon.neutral.intense" size="large" />,
    );
    expect(container).toMatchSnapshot();
  });
});
