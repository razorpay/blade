import { Keycap } from '../Keycap';
import renderWithSSR from '~utils/testing/renderWithSSR.web';

describe('<Keycap />', () => {
  it('should render Keycap on server', () => {
    const { container } = renderWithSSR(
      <Keycap size="large" isPressed>
        Esc
      </Keycap>,
    );
    expect(container).toMatchSnapshot();
  });
});
