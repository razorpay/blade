/* eslint-disable import/extensions */
import { Plan } from '../';
import { QueueItem } from '~components/Queue';
import renderWithSSR from '~utils/testing/renderWithSSR.web';

describe('<Plan />', () => {
  it('should render Plan on server', () => {
    const { container, getAllByRole } = renderWithSSR(
      <Plan title="Plan: refund today’s failed payments" isStreaming>
        <QueueItem status="completed" title="Find failed payments from today" />
        <QueueItem status="running" title="Create refunds" />
        <QueueItem title="Email customers" />
      </Plan>,
    );
    expect(getAllByRole('listitem')).toHaveLength(3);
    expect(container).toMatchSnapshot();
  });
});
