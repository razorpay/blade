/* eslint-disable import/extensions */
import { fireEvent } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { Questionnaire } from '../';
import { noteQuestion, noticeQuestion, refundQuestion } from './questions';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

const mockFocusElement = jest.fn();
jest.mock('../focusElement', () => ({
  focusElement: (element: unknown) => mockFocusElement(element),
  canMoveFocus: () => false,
}));

beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
afterAll(() => jest.restoreAllMocks());

const refundAnswer = { refund: { selectedValues: ['today'] } };

describe('<Questionnaire />', () => {
  it('should render a single choice', () => {
    const { toJSON, getByPlaceholderText } = renderWithTheme(
      <Questionnaire questions={[refundQuestion, noticeQuestion]} onSubmit={jest.fn()} />,
    );
    expect(getByPlaceholderText('Something else')).toBeTruthy();
    expect(toJSON()).toMatchSnapshot();
  });

  it('should answer and move on with one press', () => {
    const { getByText } = renderWithTheme(
      <Questionnaire questions={[refundQuestion, noticeQuestion]} onSubmit={jest.fn()} />,
    );
    fireEvent.press(getByText('Let me pick each one'));
    expect(getByText(noticeQuestion.title)).toBeTruthy();
  });

  it('should answer only one question with a double tap', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(10_000);
    const onSubmit = jest.fn();
    const { getByText } = renderWithTheme(
      <Questionnaire
        questions={[refundQuestion, { ...refundQuestion, name: 'second', title: 'Second' }]}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.press(getByText('Let me pick each one'));
    now.mockReturnValue(10_100);
    fireEvent.press(getByText('Let me pick each one'));
    expect(getByText('Second')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    now.mockReturnValue(10_500);
    fireEvent.press(getByText('Let me pick each one'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    now.mockRestore();
  });

  it.each([refundQuestion, noticeQuestion, noteQuestion])(
    'should move the screen reader to the next question: $name',
    (next) => {
      const { getByText } = renderWithTheme(
        <Questionnaire
          questions={[{ ...refundQuestion, name: 'start', title: 'Start' }, next]}
          onSubmit={jest.fn()}
        />,
      );
      mockFocusElement.mockClear();
      fireEvent.press(getByText('Let me pick each one'));
      expect(mockFocusElement).toHaveBeenCalledTimes(1);
      expect(mockFocusElement.mock.calls[0][0]).not.toBeNull();
    },
  );

  it('should submit picked options', () => {
    const onSubmit = jest.fn();
    const { toJSON, getByText } = renderWithTheme(
      <Questionnaire questions={[noticeQuestion]} onSubmit={onSubmit} />,
    );
    fireEvent.press(getByText('SMS the customer'));
    expect(toJSON()).toMatchSnapshot();
    fireEvent.press(getByText('Submit'));
    expect(onSubmit).toHaveBeenCalledWith({ value: { notices: { selectedValues: ['sms'] } } });
  });

  it('should submit a written answer', () => {
    const onSubmit = jest.fn();
    const { getByPlaceholderText, getByText } = renderWithTheme(
      <Questionnaire questions={[noteQuestion]} onSubmit={onSubmit} />,
    );
    fireEvent.changeText(getByPlaceholderText('Type a short note'), '5 to 7 days');
    fireEvent.press(getByText('Submit'));
    expect(onSubmit).toHaveBeenCalledWith({
      value: { note: { selectedValues: [], text: '5 to 7 days' } },
    });
  });

  it('should submit what is written in the Something else row', () => {
    const onSubmit = jest.fn();
    const { getByPlaceholderText, getByLabelText, queryByLabelText } = renderWithTheme(
      <Questionnaire questions={[refundQuestion]} onSubmit={onSubmit} />,
    );
    const field = getByPlaceholderText('Something else');
    fireEvent(field, 'submitEditing');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(queryByLabelText('Submit')).toBeNull();

    fireEvent.changeText(field, 'Only cards');
    fireEvent.press(getByLabelText('Submit'));
    fireEvent(field, 'submitEditing');
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onSubmit).toHaveBeenLastCalledWith({
      value: { refund: { selectedValues: [], text: 'Only cards' } },
    });
  });

  it('should show and announce an error for an empty required question', () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const onSubmit = jest.fn();
    const { getByText } = renderWithTheme(
      <Questionnaire questions={[{ ...noteQuestion, isRequired: true }]} onSubmit={onSubmit} />,
    );
    fireEvent.press(getByText('Submit'));
    expect(getByText('Type an answer to continue.')).toBeTruthy();
    expect(announce).toHaveBeenCalledWith('Type an answer to continue.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should lock the rows while sending', () => {
    const onSubmit = jest.fn();
    const { toJSON, getByText } = renderWithTheme(
      <Questionnaire
        questions={[refundQuestion]}
        defaultValue={refundAnswer}
        status="submitted"
        onSubmit={onSubmit}
      />,
    );
    fireEvent.press(getByText('Let me pick each one'));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(toJSON()).toMatchSnapshot();
  });

  it('should send again after a failure', () => {
    const onSubmit = jest.fn();
    const { getByText } = renderWithTheme(
      <Questionnaire
        questions={[refundQuestion]}
        defaultValue={refundAnswer}
        status="error"
        onSubmit={onSubmit}
      />,
    );
    fireEvent.press(getByText('Try again'));
    expect(onSubmit).toHaveBeenCalledWith({ value: refundAnswer });
  });

  it('should render the summary and the closed line', () => {
    const { getByText, unmount } = renderWithTheme(
      <Questionnaire
        questions={[refundQuestion]}
        defaultValue={refundAnswer}
        status="answered"
        onSubmit={jest.fn()}
      />,
    );
    expect(getByText('Only today’s failed payments')).toBeTruthy();
    unmount();
    const closed = renderWithTheme(
      <Questionnaire questions={[refundQuestion]} status="closed" onSubmit={jest.fn()} />,
    );
    expect(closed.getByText('Question closed: Ray no longer needs an answer')).toBeTruthy();
  });
});
