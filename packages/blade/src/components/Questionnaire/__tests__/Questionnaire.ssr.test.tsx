/* eslint-disable import/extensions */
import { Questionnaire } from '../';
import { noticeQuestion, refundQuestion } from './questions';
import renderWithSSR from '~utils/testing/renderWithSSR.web';

describe('<Questionnaire />', () => {
  it('should render Questionnaire on server', () => {
    const { container, getByRole } = renderWithSSR(
      <Questionnaire questions={[refundQuestion, noticeQuestion]} onSubmit={jest.fn()} />,
    );
    expect(getByRole('group', { name: refundQuestion.title })).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });
});
