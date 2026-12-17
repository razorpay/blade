/* eslint-disable import/extensions */
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Trace } from '../Trace';
import { TraceItem } from '../TraceItem';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';
import { Text } from '~components/Typography';

const steps = [
  <TraceItem
    key="1"
    status="done"
    title="Searched payments"
    target="order 4512"
    description="0.4s"
  />,
  <TraceItem key="2" status="running" title="Checking" target="refund eligibility" />,
  <TraceItem key="3" status="pending" title="Preparing" target="refund for pay_Qx81Lm2" />,
];

describe('<Trace />', () => {
  it('should render open with every step status', () => {
    const { container } = renderWithTheme(
      <Trace title="Explored 3 steps" description="0:12" defaultIsExpanded>
        {[
          ...steps,
          <TraceItem key="4" status="error" title="Couldn’t create refund" target="order 4512" />,
          <TraceItem
            key="5"
            status="approval"
            title="Wants to create a refund"
            target="order 4512"
          />,
          <TraceItem key="6" status="interrupted" title="Stopped" target="order 4512" />,
          <TraceItem key="7" type="thought" title="Checking the refund policy first." />,
        ]}
      </Trace>,
    );
    expect(container).toMatchSnapshot();
  });

  it('should start folded and open when the title is pressed', async () => {
    const user = userEvent.setup();
    const onExpandChange = jest.fn();
    const { getByRole } = renderWithTheme(
      <Trace title="Explored 3 steps" onExpandChange={onExpandChange}>
        {steps}
      </Trace>,
    );
    const toggle = getByRole('button', { name: /Explored 3 steps/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')).toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(onExpandChange).toHaveBeenCalledWith({ isExpanded: true });
  });

  it('should support controlled state', async () => {
    const user = userEvent.setup();
    const Controlled = (): React.ReactElement => {
      const [isExpanded, setIsExpanded] = useState(false);
      return (
        <>
          <Text>{isExpanded ? 'open' : 'folded'}</Text>
          <Trace
            title="Explored 3 steps"
            isExpanded={isExpanded}
            onExpandChange={({ isExpanded: next }) => setIsExpanded(next)}
          >
            {steps}
          </Trace>
        </>
      );
    };
    const { getByRole, getByText } = renderWithTheme(<Controlled />);
    expect(getByText('folded')).toBeInTheDocument();
    await user.click(getByRole('button', { name: /Explored 3 steps/ }));
    expect(getByText('open')).toBeInTheDocument();
  });

  it('should stay folded when controlled closed, even with defaultIsExpanded', () => {
    const { getByRole } = renderWithTheme(
      <Trace title="Explored 3 steps" isExpanded={false} defaultIsExpanded>
        {steps}
      </Trace>,
    );
    const toggle = getByRole('button', { name: /Explored 3 steps/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const body = document.getElementById(toggle.getAttribute('aria-controls') ?? '');
    expect(body).toHaveAttribute('aria-hidden', 'true');
    expect(body?.firstElementChild).toHaveStyle({ height: '0px' });
  });

  it('should pass accessibility checks', async () => {
    const { container } = renderWithTheme(
      <Trace title="Explored 3 steps" description="0:12" defaultIsExpanded>
        {steps}
      </Trace>,
    );
    await assertAccessible(container);
  });

  it('should set testID and analytics attributes', () => {
    const { getByTestId } = renderWithTheme(
      <Trace title="Explored 3 steps" testID="trace" data-analytics-name="agent-trace">
        {steps}
      </Trace>,
    );
    expect(getByTestId('trace')).toHaveAttribute('data-analytics-name', 'agent-trace');
  });
});

describe('<TraceItem />', () => {
  it('should not be a button when it has no details', () => {
    const { queryByRole, getByText } = renderWithTheme(
      <TraceItem status="done" title="Searched payments" target="order 4512" />,
    );
    expect(queryByRole('button')).not.toBeInTheDocument();
    expect(getByText('order 4512')).toBeInTheDocument();
  });

  it('should not be a button when its only details are empty conditionals', () => {
    const hasOutput = false;
    const { queryByRole } = renderWithTheme(
      <TraceItem status="done" title="Searched payments">
        {hasOutput && <Text>payment found</Text>}
        {null}
      </TraceItem>,
    );
    expect(queryByRole('button')).not.toBeInTheDocument();
  });

  it('should open its details when pressed', async () => {
    const user = userEvent.setup();
    const onExpandChange = jest.fn();
    const { getByRole } = renderWithTheme(
      <TraceItem
        status="done"
        title="Searched payments"
        target="order 4512"
        onExpandChange={onExpandChange}
      >
        <Text>payment found</Text>
      </TraceItem>,
    );
    const toggle = getByRole('button', { name: /Searched payments/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(onExpandChange).toHaveBeenCalledWith({ isExpanded: true });
  });

  it('should show the approval badge only for approval steps', () => {
    const approval = renderWithTheme(
      <TraceItem status="approval" title="Wants to create a refund" target="order 4512" />,
    );
    expect(approval.getByText('Needs approval')).toBeInTheDocument();
    approval.unmount();

    const done = renderWithTheme(
      <TraceItem status="done" title="Created a refund" target="order 4512" />,
    );
    expect(done.queryByText('Needs approval')).not.toBeInTheDocument();
  });

  it('should hide the decorative marker from assistive tech', () => {
    const { container } = renderWithTheme(<TraceItem status="running" title="Searching" />);
    expect(container.querySelector('svg')?.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
