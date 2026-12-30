/* eslint-disable import/extensions */
import userEvent from '@testing-library/user-event';
import { Suggestion, SuggestionGroup } from '../';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';
import { LinkIcon } from '~components/Icons';

const prompts = ['Show today’s failed payments', 'Why was my payout delayed?'];

describe('<SuggestionGroup />', () => {
  it('should render chips in a named group', () => {
    const { container, getByRole } = renderWithTheme(
      <SuggestionGroup>
        {prompts.map((prompt) => (
          <Suggestion key={prompt}>{prompt}</Suggestion>
        ))}
      </SuggestionGroup>,
    );
    expect(getByRole('group', { name: 'Suggested prompts' })).toBeInTheDocument();
    expect(getByRole('button', { name: prompts[0] })).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('should number the rows of a stack', () => {
    const { container, getByRole } = renderWithTheme(
      <SuggestionGroup layout="stack" accessibilityLabel="Follow-up questions">
        {prompts.map((prompt) => (
          <Suggestion key={prompt}>{prompt}</Suggestion>
        ))}
      </SuggestionGroup>,
    );
    expect(getByRole('group', { name: 'Follow-up questions' })).toBeInTheDocument();
    expect(getByRole('button', { name: `1. ${prompts[0]}` })).toBeInTheDocument();
    expect(getByRole('button', { name: `2. ${prompts[1]}` })).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('should send the label, or the value when given', async () => {
    const user = userEvent.setup();
    const onSuggestionClick = jest.fn();
    const onClick = jest.fn();
    const { getByRole } = renderWithTheme(
      <SuggestionGroup layout="wrap" onSuggestionClick={onSuggestionClick}>
        <Suggestion onClick={onClick}>{prompts[0]}</Suggestion>
        <Suggestion value="Create a payment link for ₹500">Payment link</Suggestion>
      </SuggestionGroup>,
    );

    await user.click(getByRole('button', { name: prompts[0] }));
    expect(onClick).toHaveBeenCalledWith({ value: prompts[0] });
    expect(onSuggestionClick).toHaveBeenCalledWith({ value: prompts[0] });

    await user.click(getByRole('button', { name: 'Payment link' }));
    expect(onSuggestionClick).toHaveBeenLastCalledWith({ value: 'Create a payment link for ₹500' });
  });

  it('should send from the keyboard', async () => {
    const user = userEvent.setup();
    const onSuggestionClick = jest.fn();
    const { getByRole } = renderWithTheme(
      <SuggestionGroup layout="wrap" onSuggestionClick={onSuggestionClick}>
        {prompts.map((prompt) => (
          <Suggestion key={prompt}>{prompt}</Suggestion>
        ))}
      </SuggestionGroup>,
    );

    await user.tab();
    expect(getByRole('button', { name: prompts[0] })).toHaveFocus();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onSuggestionClick).toHaveBeenCalledWith({ value: prompts[1] });
  });

  it('should not send when the group or one suggestion is disabled', async () => {
    const user = userEvent.setup();
    const onSuggestionClick = jest.fn();
    const group = renderWithTheme(
      <SuggestionGroup layout="wrap" isDisabled onSuggestionClick={onSuggestionClick}>
        {prompts.map((prompt) => (
          <Suggestion key={prompt}>{prompt}</Suggestion>
        ))}
      </SuggestionGroup>,
    );
    group.getAllByRole('button').forEach((button) => expect(button).toBeDisabled());
    await user.click(group.getAllByRole('button')[0]);
    expect(onSuggestionClick).not.toHaveBeenCalled();
    group.unmount();

    const { getAllByRole } = renderWithTheme(
      <SuggestionGroup layout="wrap" onSuggestionClick={onSuggestionClick}>
        <Suggestion>{prompts[0]}</Suggestion>
        <Suggestion isDisabled>{prompts[1]}</Suggestion>
      </SuggestionGroup>,
    );
    const [enabled, disabled] = getAllByRole('button');
    expect(enabled).toBeEnabled();
    expect(disabled).toBeDisabled();
  });

  it('should keep a disabled group off when a suggestion sets isDisabled to false', () => {
    const { getByRole } = renderWithTheme(
      <SuggestionGroup layout="wrap" isDisabled>
        <Suggestion isDisabled={false}>{prompts[0]}</Suggestion>
      </SuggestionGroup>,
    );
    expect(getByRole('button')).toBeDisabled();
  });

  it('should show an icon on chips but not on stack rows', () => {
    const chips = renderWithTheme(
      <SuggestionGroup layout="wrap">
        <Suggestion icon={LinkIcon}>Payment link</Suggestion>
      </SuggestionGroup>,
    );
    expect(chips.container.querySelector('svg')).not.toBeNull();
    chips.unmount();

    const rows = renderWithTheme(
      <SuggestionGroup layout="stack">
        <Suggestion icon={LinkIcon}>Payment link</Suggestion>
      </SuggestionGroup>,
    );
    expect(rows.container.querySelector('svg')).toBeNull();
  });

  it('should pass accessibility checks', async () => {
    const { container } = renderWithTheme(
      <SuggestionGroup layout="stack">
        {prompts.map((prompt) => (
          <Suggestion key={prompt}>{prompt}</Suggestion>
        ))}
      </SuggestionGroup>,
    );
    await assertAccessible(container);
  });

  it('should set testID and analytics attributes', () => {
    const { getByTestId } = renderWithTheme(
      <SuggestionGroup testID="suggestions" data-analytics-name="chat-suggestions">
        <Suggestion testID="suggestion" data-analytics-name="failed-payments">
          {prompts[0]}
        </Suggestion>
      </SuggestionGroup>,
    );
    expect(getByTestId('suggestions')).toHaveAttribute('data-analytics-name', 'chat-suggestions');
    expect(getByTestId('suggestion')).toHaveAttribute('data-analytics-name', 'failed-payments');
  });
});
