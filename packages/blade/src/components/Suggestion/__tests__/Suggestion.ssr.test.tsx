/* eslint-disable import/extensions */
import { Suggestion, SuggestionGroup } from '../';
import renderWithSSR from '~utils/testing/renderWithSSR.web';

describe('<SuggestionGroup />', () => {
  it('should render SuggestionGroup on server', () => {
    const { container, getAllByRole } = renderWithSSR(
      <SuggestionGroup>
        <Suggestion>Show today’s failed payments</Suggestion>
        <Suggestion>Why was my payout delayed?</Suggestion>
      </SuggestionGroup>,
    );
    expect(getAllByRole('button')).toHaveLength(2);
    expect(container).toMatchSnapshot();
  });
});
