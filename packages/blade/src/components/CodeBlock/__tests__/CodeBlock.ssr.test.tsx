/* eslint-disable import/extensions */
import { CodeBlock } from '../CodeBlock';
import renderWithSSR from '~utils/testing/renderWithSSR.web';

describe('<CodeBlock />', () => {
  it('should render CodeBlock on server', () => {
    const { container } = renderWithSSR(
      <CodeBlock title="refund.json" language="json" code={'{\n  "amount": 249900\n}'} />,
    );
    expect(container).toMatchSnapshot();
  });
});
