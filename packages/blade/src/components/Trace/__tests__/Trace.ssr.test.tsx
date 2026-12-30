/* eslint-disable import/extensions */
import { Trace } from '../Trace';
import { TraceItem } from '../TraceItem';
import renderWithSSR from '~utils/testing/renderWithSSR.web';

describe('<Trace />', () => {
  it('should render Trace on server', () => {
    const { container } = renderWithSSR(
      <Trace title="Explored 2 steps" description="0:12" defaultIsExpanded>
        <TraceItem status="completed" title="Searched payments" target="order 4512" />
        <TraceItem status="running" title="Checking" target="refund eligibility" />
      </Trace>,
    );
    expect(container).toMatchSnapshot();
  });
});
