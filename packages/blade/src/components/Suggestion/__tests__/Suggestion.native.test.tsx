/* eslint-disable import/extensions */
import { fireEvent } from '@testing-library/react-native';
import { Suggestion, SuggestionGroup } from '../';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
afterAll(() => jest.restoreAllMocks());

describe('<SuggestionGroup />', () => {
  it('should render chips that scroll sideways', () => {
    const { toJSON, getByText } = renderWithTheme(
      <SuggestionGroup>
        <Suggestion>Show today’s failed payments</Suggestion>
        <Suggestion>Why was my payout delayed?</Suggestion>
      </SuggestionGroup>,
    );
    expect(getByText('Show today’s failed payments')).toBeTruthy();
    expect(toJSON()).toMatchSnapshot();
  });

  it('should number stack rows and send the value on press', () => {
    const onSuggestionClick = jest.fn();
    const { getByText } = renderWithTheme(
      <SuggestionGroup layout="stack" onSuggestionClick={onSuggestionClick}>
        <Suggestion>Why is the netbanking pending?</Suggestion>
        <Suggestion value="Refund pay_Qx81Lm2">How do I refund a failed payment?</Suggestion>
      </SuggestionGroup>,
    );
    fireEvent.press(getByText('2. How do I refund a failed payment?'));
    expect(onSuggestionClick).toHaveBeenCalledWith({ value: 'Refund pay_Qx81Lm2' });
  });

  it('should let screen readers reach each suggestion', () => {
    const { getByTestId, getAllByRole } = renderWithTheme(
      <SuggestionGroup testID="suggestions">
        <Suggestion>Show today’s failed payments</Suggestion>
        <Suggestion>Why was my payout delayed?</Suggestion>
      </SuggestionGroup>,
    );
    // an accessible container would be read as one element, hiding the buttons inside it
    expect(getByTestId('suggestions').props.accessible).toBe(false);
    expect(getAllByRole('button')).toHaveLength(2);
  });

  it('should not send when disabled', () => {
    const onSuggestionClick = jest.fn();
    const { getByText } = renderWithTheme(
      <SuggestionGroup layout="wrap" isDisabled onSuggestionClick={onSuggestionClick}>
        <Suggestion>Show today’s failed payments</Suggestion>
      </SuggestionGroup>,
    );
    fireEvent.press(getByText('Show today’s failed payments'));
    expect(onSuggestionClick).not.toHaveBeenCalled();
  });
});
