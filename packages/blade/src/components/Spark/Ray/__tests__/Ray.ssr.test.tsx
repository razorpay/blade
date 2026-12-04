import { renderToString } from 'react-dom/server';
import { Ray } from '../Ray';
import renderWithSSR from '~utils/testing/renderWithSSR.web';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

describe('<Ray />', () => {
  it('should render Ray on server', () => {
    const { container } = renderWithSSR(<Ray accessibilityLabel="Ray" />);
    expect(container).toMatchSnapshot();
  });

  it('should render his status region empty on the server (filled once he is mounted, so the label is announced)', () => {
    const html = renderToString(
      <BladeProvider themeTokens={bladeTheme}>
        <Ray accessibilityLabel="Searching your settlements…" state="searching" />
      </BladeProvider>,
    );
    expect(html).toContain('role="status"');
    expect(html).not.toContain('Searching your settlements…');
  });
});
