import { waitFor } from '@testing-library/react';
import { RazorSenseLoader } from '../index';
import renderWithSSR from '~utils/testing/renderWithSSR.web';

// (on the server: its markup, with no canvas and no GPU work; on the client it hydrates without a mismatch)
describe('<RazorSenseLoader />', () => {
  it('should render RazorSenseLoader on server', async () => {
    const { container } = renderWithSSR(<RazorSenseLoader isLoading />);
    expect(container.querySelector('[data-blade-component="razorsense-loader"]')).not.toBeNull();
    // (hydrated, it goes to its still, jsdom having no WebGL2: waited for, so the update lands inside the test, wrapped in act)
    await waitFor(() => expect(container.querySelector('img')).not.toBeNull());
  });
});
