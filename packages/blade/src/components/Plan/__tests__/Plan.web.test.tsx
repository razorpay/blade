/* eslint-disable import/extensions */
import userEvent from '@testing-library/user-event';
import { waitFor } from '@testing-library/react';
import { Plan } from '../';
import { QueueItem } from '~components/Queue';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';

const title = 'Plan: refund today’s failed payments';

const RunningPlan = (): React.ReactElement => (
  <Plan title={title} isStreaming>
    <QueueItem status="completed" title="Find failed payments from today" />
    <QueueItem status="completed" title="Check refund eligibility" />
    <QueueItem status="running" title="Create refunds" />
    <QueueItem title="Email customers" />
  </Plan>
);

describe('<Plan />', () => {
  it('should render a running plan, open, counting completed steps', () => {
    const { container, getByRole, getAllByRole } = renderWithTheme(<RunningPlan />);
    const header = getByRole('button', { name: /Plan: refund today’s failed payments/ });
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(header).toHaveTextContent('· 2 of 4 done');
    expect(getAllByRole('listitem')).toHaveLength(4);
    expect(container).toMatchSnapshot();
  });

  it('should read each step’s status to screen readers', () => {
    const { getAllByRole } = renderWithTheme(<RunningPlan />);
    const [first, , third, fourth] = getAllByRole('listitem');
    expect(first).toHaveTextContent('Done: Find failed payments from today');
    expect(third).toHaveTextContent('In progress: Create refunds');
    expect(fourth).toHaveTextContent('To do: Email customers');
  });

  it('should show a cut off plan as interrupted, not done', () => {
    const steps = [
      <QueueItem key="1" status="completed" title="Find failed payments from today" />,
      <QueueItem key="2" status="interrupted" title="Create refunds" />,
      <QueueItem key="3" title="Email customers" />,
    ];
    const getHeaderIcon = (container: HTMLElement): string | undefined =>
      container.querySelector('button svg')?.innerHTML;

    const done = renderWithTheme(
      <Plan title={title}>
        <QueueItem status="completed" title="Find failed payments from today" />
      </Plan>,
    );
    const doneIcon = getHeaderIcon(done.container);
    done.unmount();

    const running = renderWithTheme(
      <Plan title={title} isStreaming>
        {steps}
      </Plan>,
    );
    const runningIcon = getHeaderIcon(running.container);
    running.unmount();

    const { container, getByRole, getAllByRole } = renderWithTheme(
      <Plan title={title}>{steps}</Plan>,
    );
    expect(getByRole('button')).toHaveTextContent('· 1 of 3 done');
    expect(getAllByRole('listitem')[1]).toHaveTextContent('Interrupted: Create refunds');
    expect(getHeaderIcon(container)).toBeTruthy();
    expect(getHeaderIcon(container)).not.toBe(doneIcon);
    expect(getHeaderIcon(container)).not.toBe(runningIcon);
    expect(container).toMatchSnapshot();
  });

  it('should fold and open from the header, by mouse and keyboard', async () => {
    const user = userEvent.setup();
    const onExpandChange = jest.fn();
    const { getByRole } = renderWithTheme(
      <Plan title={title} onExpandChange={onExpandChange}>
        <QueueItem status="completed" title="Find failed payments from today" />
      </Plan>,
    );
    const header = getByRole('button', { name: /Plan: refund/ });
    const steps = document.getElementById(header.getAttribute('aria-controls') ?? '');
    expect(steps).not.toBeNull();

    await user.click(header);
    expect(header).toHaveAttribute('aria-expanded', 'false');
    expect(onExpandChange).toHaveBeenLastCalledWith({ isExpanded: false });
    await waitFor(() => expect(steps).toHaveAttribute('aria-hidden', 'true'));

    header.focus();
    await user.keyboard('{Enter}');
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(onExpandChange).toHaveBeenLastCalledWith({ isExpanded: true });
  });

  it('should start folded with defaultIsExpanded, and follow isExpanded when controlled', () => {
    const folded = renderWithTheme(
      <Plan title={title} defaultIsExpanded={false}>
        <QueueItem status="completed" title="Find failed payments from today" />
      </Plan>,
    );
    expect(folded.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    folded.unmount();

    const controlled = renderWithTheme(
      <Plan title={title} isExpanded={false} defaultIsExpanded>
        <QueueItem status="completed" title="Find failed payments from today" />
      </Plan>,
    );
    expect(controlled.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  });

  it('should pass accessibility checks', async () => {
    const { container } = renderWithTheme(<RunningPlan />);
    await assertAccessible(container);
  });

  it('should set testID and analytics attributes', () => {
    const { getByTestId } = renderWithTheme(
      <Plan title={title} testID="plan" data-analytics-name="refund-plan">
        <QueueItem testID="step" data-analytics-name="find-payments" title="Find payments" />
      </Plan>,
    );
    expect(getByTestId('plan')).toHaveAttribute('data-analytics-name', 'refund-plan');
    expect(getByTestId('step')).toHaveAttribute('data-analytics-name', 'find-payments');
  });
});
