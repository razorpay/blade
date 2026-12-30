/* eslint-disable import/extensions */
import { fireEvent } from '@testing-library/react-native';
import { Plan } from '../';
import { QueueItem } from '~components/Queue';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
afterAll(() => jest.restoreAllMocks());

describe('<Plan />', () => {
  it('should render a running plan with its count', () => {
    const { toJSON, getByText } = renderWithTheme(
      <Plan title="Plan: refund today’s failed payments" isStreaming>
        <QueueItem status="completed" title="Find failed payments from today" />
        <QueueItem status="running" title="Create refunds" />
        <QueueItem title="Email customers" />
      </Plan>,
    );
    expect(getByText('· 1 of 3 done')).toBeTruthy();
    expect(toJSON()).toMatchSnapshot();
  });

  it('should render an interrupted plan', () => {
    const { toJSON, getByText } = renderWithTheme(
      <Plan title="Plan from before your last message">
        <QueueItem status="completed" title="Find failed payments from today" />
        <QueueItem status="interrupted" title="Create refunds" />
      </Plan>,
    );
    expect(getByText('· 1 of 2 done')).toBeTruthy();
    expect(getByText('Interrupted: ')).toBeTruthy();
    expect(toJSON()).toMatchSnapshot();
  });

  it('should only use accessibility roles that React Native supports', () => {
    const consoleLog = jest.spyOn(console, 'log').mockImplementation();
    renderWithTheme(
      <Plan title="Plan: refund today’s failed payments">
        <QueueItem status="completed" title="Find failed payments from today" />
      </Plan>,
    );
    // makeAccessible logs each unsupported role, in production too
    expect(consoleLog).not.toHaveBeenCalled();
    consoleLog.mockRestore();
  });

  it('should fold when the header is pressed', () => {
    const onExpandChange = jest.fn();
    const { getByRole } = renderWithTheme(
      <Plan title="Plan: refund today’s failed payments" onExpandChange={onExpandChange}>
        <QueueItem status="completed" title="Find failed payments from today" />
      </Plan>,
    );
    fireEvent.press(getByRole('button'));
    expect(onExpandChange).toHaveBeenCalledWith({ isExpanded: false });
  });
});
