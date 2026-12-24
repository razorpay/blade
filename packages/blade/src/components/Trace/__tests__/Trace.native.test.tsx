/* eslint-disable import/extensions */
import { fireEvent, within } from '@testing-library/react-native';
import { Trace } from '../Trace';
import { TraceItem } from '../TraceItem';
import renderWithTheme from '~utils/testing/renderWithTheme.native';
import { Text } from '~components/Typography';

beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
afterAll(() => jest.restoreAllMocks());

describe('<Trace />', () => {
  it('should render open with steps', () => {
    const { toJSON } = renderWithTheme(
      <Trace title="Explored 3 steps" description="0:12" defaultIsExpanded>
        <TraceItem status="completed" title="Searched payments" target="order 4512" />
        <TraceItem status="running" title="Checking" target="refund eligibility" />
        <TraceItem status="approval" title="Wants to create a refund" target="order 4512" />
        <TraceItem type="thought" title="Checking the refund policy first." />
      </Trace>,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should open when the title is pressed', () => {
    const onExpandChange = jest.fn();
    const { getAllByRole } = renderWithTheme(
      <Trace title="Explored 1 step" onExpandChange={onExpandChange}>
        <TraceItem status="completed" title="Searched payments" target="order 4512" />
      </Trace>,
    );
    const [toggle] = getAllByRole('button');
    expect(toggle.props.accessibilityState).toEqual({ expanded: false });
    fireEvent.press(toggle);
    expect(onExpandChange).toHaveBeenCalledWith({ isExpanded: true });
  });
});

describe('<TraceItem />', () => {
  it('should open its details when pressed', () => {
    const onExpandChange = jest.fn();
    const { getByRole } = renderWithTheme(
      <TraceItem status="error" title="Couldn’t create refund" onExpandChange={onExpandChange}>
        <Text>Payment is already refunded</Text>
      </TraceItem>,
    );
    fireEvent.press(getByRole('button'));
    expect(onExpandChange).toHaveBeenCalledWith({ isExpanded: true });
  });

  it.each([
    ['pending', 'Not started: '],
    ['running', 'In progress: '],
    ['error', 'Failed: '],
    ['interrupted', 'Interrupted: '],
  ] as const)('should read the status of a %s step inside its button', (status, label) => {
    const { getByRole } = renderWithTheme(
      <TraceItem status={status} title="Refund">
        <Text>details</Text>
      </TraceItem>,
    );
    expect(within(getByRole('button')).getByText(label)).toBeTruthy();
  });

  it.each([
    ['action', 'completed'],
    ['action', 'approval'],
    ['thought', 'pending'],
    ['thought', 'running'],
    ['thought', 'error'],
    ['thought', 'interrupted'],
  ] as const)('should not read a status for an %s with status %s', (type, status) => {
    const { queryByText } = renderWithTheme(
      <TraceItem type={type} status={status} title="Refund" />,
    );
    expect(queryByText(/: $/)).toBeNull();
  });
});
