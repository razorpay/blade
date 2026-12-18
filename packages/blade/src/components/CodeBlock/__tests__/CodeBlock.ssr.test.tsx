/* eslint-disable import/extensions */
import { CodeBlock } from '../CodeBlock';
import renderWithSSR from '~utils/testing/renderWithSSR.web';

describe('<CodeBlock />', () => {
  it('should render CodeBlock on server', () => {
    // The server renders the copy button. The test browser has no clipboard, so the button hides
    // after hydrating, without a hydration mismatch.
    const { container, queryByRole } = renderWithSSR(
      <CodeBlock title="refund.json" language="json" code={'{\n  "amount": 249900\n}'} />,
    );
    expect(queryByRole('button')).not.toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });
});
