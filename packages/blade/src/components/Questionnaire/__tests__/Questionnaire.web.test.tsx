/* eslint-disable import/extensions */
import React from 'react';
import userEvent from '@testing-library/user-event';
import { act, fireEvent } from '@testing-library/react';
import { Questionnaire } from '../';
import type { QuestionnaireProps, QuestionnaireValue } from '../';
import { noteQuestion, noticeQuestion, refundQuestion } from './questions';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';

const questions = [refundQuestion, noticeQuestion];
const required = { isRequired: true };
const refundAnswer: QuestionnaireValue = { refund: { selectedValues: ['today'] } };
const allAnswers: QuestionnaireValue = {
  ...refundAnswer,
  notices: { selectedValues: ['email', 'sms'] },
};

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
const setup = (props: Partial<QuestionnaireProps> = {}) => {
  const onSubmit = jest.fn();
  const onChange = jest.fn();
  const getElement = (next: Partial<QuestionnaireProps> = {}): React.ReactElement => (
    <Questionnaire
      questions={questions}
      onSubmit={onSubmit}
      onChange={onChange}
      {...props}
      {...next}
    />
  );
  const view = renderWithTheme(getElement());
  const update = (next: Partial<QuestionnaireProps>): void =>
    view.rerender(<BladeProvider themeTokens={bladeTheme}>{getElement(next)}</BladeProvider>);
  return { ...view, update, onSubmit, onChange, user: userEvent.setup() };
};

// a product that marks the answers as being sent, as the docs ask
const SendingQuestionnaire = ({
  onSubmit,
  ...props
}: Omit<QuestionnaireProps, 'status'>): React.ReactElement => {
  const [status, setStatus] = React.useState<QuestionnaireProps['status']>('ready');
  return (
    <>
      <Questionnaire
        {...props}
        status={status}
        onSubmit={(event) => {
          setStatus('submitted');
          onSubmit(event);
        }}
      />
      <button onClick={() => setStatus('error')}>fail</button>
      <button onClick={() => setStatus('answered')}>finish</button>
      <input aria-label="chat" />
    </>
  );
};

describe('<Questionnaire />', () => {
  describe('single choice', () => {
    it('should render numbered rows with Something else last', () => {
      const { container, getAllByRole, getByRole, getByText } = setup();
      expect(getByRole('group', { name: refundQuestion.title })).toBeInTheDocument();
      const rows = getAllByRole('button').map((row) => row.textContent);
      expect(rows).toEqual([
        '', // back
        '', // forward
        '1Only today’s failed payments Suggested',
        '2All failed payments this week Up to 42 payments',
        '3Let me pick each one',
        'Skip',
      ]);
      const field = getByRole('textbox', { name: 'Something else' });
      expect(field).toHaveAttribute('placeholder', 'Something else');
      const controls = [...container.querySelectorAll('button, textarea')];
      expect(controls.indexOf(field)).toBe(rows.length - 1);
      expect(getByText('1 of 2')).toBeInTheDocument();
      expect(container.querySelector('input')).toBeNull();
      expect(container).toMatchSnapshot();
    });

    it('should answer and move on with one press', async () => {
      const { user, getByRole, getByText, onChange, onSubmit } = setup();
      await user.click(getByRole('button', { name: /Let me pick/ }));
      expect(onChange).toHaveBeenCalledWith({ value: { refund: { selectedValues: ['pick'] } } });
      expect(getByText(noticeQuestion.title)).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('should submit when the last question is answered', async () => {
      const { user, getByRole, onSubmit } = setup({ questions: [refundQuestion] });
      await user.click(getByRole('button', { name: /Only today/ }));
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith({ value: refundAnswer });
    });

    it('should ignore the second click of a double click', async () => {
      const { user, getByRole, getByText } = setup({
        questions: [refundQuestion, { ...refundQuestion, name: 'second', title: 'Second?' }],
      });
      const row = getByRole('button', { name: /Only today/ });
      const position = { target: row };
      await user.pointer([{ ...position, keys: '[MouseLeft]' }]);
      expect(getByText('Second?')).toBeInTheDocument();
      const nextRow = getByRole('button', { name: /Only today/ });
      nextRow.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }));
      expect(getByText('Second?')).toBeInTheDocument();
      expect(getByText('2 of 2')).toBeInTheDocument();
    });

    it('should take a written answer in the Something else row itself', async () => {
      const { user, getByRole, getAllByRole, onSubmit } = setup({ questions: [refundQuestion] });
      const field = getByRole('textbox', { name: 'Something else' });
      await user.click(field);
      await user.type(field, 'Only card payments');
      expect(getAllByRole('textbox')).toEqual([field]);
      await user.click(getByRole('button', { name: 'Submit' }));
      expect(onSubmit).toHaveBeenCalledWith({
        value: { refund: { selectedValues: [], text: 'Only card payments' } },
      });
    });

    it('should focus the field when any part of the Something else row is clicked', async () => {
      const { user, getByRole } = setup();
      const field = getByRole('textbox', { name: 'Something else' });
      await user.click(field.closest('label')!);
      expect(field).toHaveFocus();
    });

    it('should offer the arrow of Something else only once there is text', async () => {
      const { user, getByRole, queryByRole } = setup({ questions: [refundQuestion] });
      expect(queryByRole('button', { name: 'Submit' })).toBeNull();
      await user.type(getByRole('textbox'), ' ');
      expect(queryByRole('button', { name: 'Submit' })).toBeNull();
      await user.type(getByRole('textbox'), 'Hi');
      expect(getByRole('button', { name: 'Submit' })).toBeInTheDocument();
    });

    it('should replace the picked row while writing', async () => {
      const { user, getByRole, onChange } = setup({
        questions: [refundQuestion],
        defaultValue: refundAnswer,
      });
      await user.type(getByRole('textbox'), 'H');
      expect(onChange).toHaveBeenLastCalledWith({
        value: { refund: { selectedValues: [], text: 'H' } },
      });
      expect(getByRole('button', { name: /Only today/ })).toHaveAttribute('aria-pressed', 'false');
    });

    it('should drop the written answer when a row is picked instead', async () => {
      const { user, getByRole, onSubmit } = setup({ questions: [refundQuestion] });
      await user.type(getByRole('textbox'), 'Hm');
      await user.click(getByRole('button', { name: /Only today/ }));
      expect(onSubmit).toHaveBeenCalledWith({ value: refundAnswer });
    });

    it('should ask to choose an option when a required one is sent empty', async () => {
      const { user, getByRole, onSubmit } = setup({
        questions: [{ ...refundQuestion, ...required }],
        status: 'error',
      });
      await user.click(getByRole('button', { name: 'Try again' }));
      expect(getByRole('alert')).toHaveTextContent('Choose an option to continue.');
      expect(getByRole('button', { name: /Only today/ })).toHaveFocus();
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('Enter in Something else', () => {
    it.each([refundQuestion, noticeQuestion])('should submit the text: $name', async (question) => {
      const { user, getByRole, onSubmit } = setup({ questions: [question] });
      await user.type(getByRole('textbox'), 'Hi{Enter}');
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith({
        value: { [question.name]: { selectedValues: [], text: 'Hi' } },
      });
    });

    it('should do nothing while the field is empty', async () => {
      const { user, getByRole, onSubmit, onChange } = setup({ questions: [refundQuestion] });
      await user.type(getByRole('textbox'), '{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should add a line with Shift and Enter', async () => {
      const { user, getByRole, onSubmit } = setup({ questions: [refundQuestion] });
      await user.type(getByRole('textbox'), 'a{Shift>}{Enter}{/Shift}b');
      expect(getByRole('textbox')).toHaveValue('a\nb');
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('should not submit while choosing a character in an input method', () => {
      const { getByRole, onSubmit } = setup({
        questions: [refundQuestion],
        defaultValue: { refund: { selectedValues: [], text: 'に' } },
      });
      fireEvent.keyDown(getByRole('textbox'), { key: 'Enter', isComposing: true });
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('number keys', () => {
    it('should pick a row while focus is in the card', async () => {
      const { user, getByRole, getByText, onChange } = setup();
      getByRole('button', { name: /Only today/ }).focus();
      await user.keyboard('2');
      expect(onChange).toHaveBeenCalledWith({ value: { refund: { selectedValues: ['week'] } } });
      expect(getByText(noticeQuestion.title)).toBeInTheDocument();
    });

    it('should do nothing while focus is outside the card', async () => {
      const { user, onChange } = setup();
      await user.keyboard('2');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should type into a field rather than pick a row', async () => {
      const { user, getByRole, onChange } = setup();
      await user.type(getByRole('textbox'), '2');
      expect(onChange).toHaveBeenLastCalledWith({
        value: { refund: { selectedValues: [], text: '2' } },
      });
    });

    it.each(['{Control>}2{/Control}', '{Meta>}2{/Meta}', '{Alt>}2{/Alt}', '9', '0'])(
      'should ignore %s',
      async (keys) => {
        const { user, getByRole, onChange } = setup();
        getByRole('button', { name: /Only today/ }).focus();
        await user.keyboard(keys);
        expect(onChange).not.toHaveBeenCalled();
      },
    );

    it('should answer only one question when a number is held down', () => {
      const { getByRole, getByText } = setup({
        questions: [refundQuestion, { ...refundQuestion, name: 'second' }, noteQuestion],
      });
      fireEvent.keyDown(getByRole('button', { name: /Only today/ }), { key: '1' });
      fireEvent.keyDown(getByRole('button', { name: /Only today/ }), { key: '1', repeat: true });
      expect(getByText('2 of 3')).toBeInTheDocument();
    });

    it('should do nothing on a multiple choice question', async () => {
      const { user, getAllByRole, onChange } = setup({ questions: [noticeQuestion] });
      getAllByRole('checkbox')[0].focus();
      await user.keyboard('2');
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('multiple choice and text', () => {
    it('should render checkboxes with Skip and Submit', () => {
      const { container, getAllByRole, getByRole } = setup({ defaultValue: refundAnswer });
      expect(getAllByRole('checkbox')).toHaveLength(3);
      expect(getByRole('button', { name: 'Skip' })).toBeInTheDocument();
      expect(getByRole('button', { name: 'Submit' })).toBeInTheDocument();
      expect(container).toMatchSnapshot();
    });

    it('should submit picked options in the order they are listed, with a written one', async () => {
      const { user, getByRole, onSubmit } = setup({ questions: [noticeQuestion] });
      await user.click(getByRole('checkbox', { name: /SMS/ }));
      await user.click(getByRole('checkbox', { name: /Email/ }));
      await user.click(getByRole('checkbox', { name: /Slack/ }));
      await user.click(getByRole('checkbox', { name: /Slack/ }));
      await user.type(getByRole('textbox', { name: 'Something else' }), 'Call them');
      await user.click(getByRole('button', { name: 'Submit' }));
      expect(onSubmit).toHaveBeenCalledWith({
        value: { notices: { selectedValues: ['email', 'sms'], text: 'Call them' } },
      });
    });

    it('should name the text box after the question', async () => {
      const { container, user, getByRole, onSubmit } = setup({ questions: [noteQuestion] });
      const input = getByRole('textbox', { name: noteQuestion.title });
      expect(input).toHaveAttribute('placeholder', 'Type a short note');
      expect(container).toMatchSnapshot();
      await user.type(input, '5 to 7 days');
      await user.click(getByRole('button', { name: 'Submit' }));
      expect(onSubmit).toHaveBeenCalledWith({
        value: { note: { selectedValues: [], text: '5 to 7 days' } },
      });
    });
  });

  describe('required questions', () => {
    it('should show Skip only on optional questions', () => {
      const { queryByRole } = setup({ questions: [{ ...noticeQuestion, ...required }] });
      expect(queryByRole('button', { name: 'Skip' })).toBeNull();
    });

    it('should announce an empty submit and focus the first answer', async () => {
      const { container, user, getByRole, getAllByRole, onSubmit } = setup({
        questions: [{ ...noticeQuestion, ...required }],
      });
      await user.click(getByRole('button', { name: 'Submit' }));
      expect(getByRole('alert')).toHaveTextContent('Choose at least one option to continue.');
      expect(getAllByRole('checkbox')[0]).toHaveFocus();
      expect(getAllByRole('checkbox')[0]).toBeInvalid();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(container).toMatchSnapshot();
    });

    it('should clear the error once the user answers', async () => {
      const { user, getByRole, queryByRole } = setup({
        questions: [{ ...noticeQuestion, ...required }],
      });
      await user.click(getByRole('button', { name: 'Submit' }));
      await user.click(getByRole('checkbox', { name: /Email/ }));
      expect(queryByRole('alert')).toBeNull();
    });

    it('should not accept only spaces as an answer', async () => {
      const { user, getByRole, onSubmit } = setup({
        questions: [{ ...noteQuestion, ...required }],
      });
      await user.type(getByRole('textbox'), '   ');
      await user.click(getByRole('button', { name: 'Submit' }));
      expect(getByRole('alert')).toHaveTextContent('Type an answer to continue.');
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('moving between questions', () => {
    it('should hide the arrows when there is one question', () => {
      const { queryByRole, queryByText } = setup({ questions: [refundQuestion] });
      expect(queryByRole('button', { name: 'Previous question' })).toBeNull();
      expect(queryByText('1 of 1')).toBeNull();
    });

    it('should keep answers on Back, and dim forward until answered', async () => {
      const { user, getByRole } = setup();
      const forward = (): HTMLElement => getByRole('button', { name: 'Next question' });
      expect(forward()).toBeDisabled();
      expect(getByRole('button', { name: 'Previous question' })).toBeDisabled();
      await user.click(getByRole('button', { name: /Let me pick/ }));
      await user.click(getByRole('checkbox', { name: /SMS/ }));
      await user.click(getByRole('button', { name: 'Previous question' }));
      expect(getByRole('button', { name: /Let me pick/ })).toHaveAttribute('aria-pressed', 'true');
      expect(forward()).toBeEnabled();
      await user.click(forward());
      expect(getByRole('checkbox', { name: /SMS/ })).toBeChecked();
    });

    it('should leave a skipped question out of the answers', async () => {
      const { user, getByRole, onSubmit } = setup();
      await user.click(getByRole('button', { name: 'Skip' }));
      await user.click(getByRole('checkbox', { name: /SMS/ }));
      await user.click(getByRole('button', { name: 'Submit' }));
      expect(onSubmit).toHaveBeenCalledWith({ value: { notices: { selectedValues: ['sms'] } } });
    });

    it('should drop an answer that is skipped later', async () => {
      const { user, getByRole, onSubmit } = setup({
        questions: [noticeQuestion],
        defaultValue: { notices: { selectedValues: ['sms'] } },
      });
      await user.click(getByRole('button', { name: 'Skip' }));
      expect(onSubmit).toHaveBeenCalledWith({ value: {} });
    });

    it('should open on the first question without an answer', () => {
      const { getByText } = setup({ defaultValue: refundAnswer });
      expect(getByText('2 of 2')).toBeInTheDocument();
    });

    it('should go back to a required question whose answer went missing', async () => {
      const { user, getByRole, getByText, update, onSubmit } = setup({
        questions: [{ ...noticeQuestion, ...required }, noteQuestion],
        value: { notices: { selectedValues: ['sms'] } },
      });
      expect(getByText('2 of 2')).toBeInTheDocument();
      update({ value: {} });
      await user.click(getByRole('button', { name: 'Submit' }));
      expect(getByText('1 of 2')).toBeInTheDocument();
      expect(getByRole('alert')).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('should stay on a question when the list gets shorter', () => {
      const { getByText, update } = setup({ defaultValue: refundAnswer });
      update({ questions: [refundQuestion] });
      expect(getByText(refundQuestion.title)).toBeInTheDocument();
    });
  });

  describe('changing questions', () => {
    it('should open a new set on its first question', () => {
      const { getByText, update } = setup({ defaultValue: allAnswers });
      expect(getByText('2 of 2')).toBeInTheDocument();
      update({
        questions: [
          { ...noteQuestion, name: 'first' },
          { ...noteQuestion, name: 'other' },
        ],
      });
      expect(getByText('1 of 2')).toBeInTheDocument();
    });

    it('should stay on the same question when one is added before it', () => {
      const { getByText, update } = setup();
      update({ questions: [noteQuestion, refundQuestion, noticeQuestion] });
      expect(getByText(refundQuestion.title)).toBeInTheDocument();
      expect(getByText('2 of 3')).toBeInTheDocument();
    });

    it('should not take focus from another field after the focused row is gone', async () => {
      const { user, getByRole, update } = setup();
      getByRole('button', { name: /Only today/ }).focus();
      update({ questions: [noteQuestion] });
      const chat = document.createElement('input');
      document.body.appendChild(chat);
      await user.click(chat);
      update({ questions: [noteQuestion], status: 'closed' });
      expect(chat).toHaveFocus();
      chat.remove();
    });
  });

  it('should keep focus in Something else while a saved answer is cleared', async () => {
    const { user, getByRole } = setup({
      defaultValue: { refund: { selectedValues: [], text: 'Hi' }, notices: allAnswers.notices },
    });
    await user.click(getByRole('button', { name: 'Previous question' }));
    await user.clear(getByRole('textbox'));
    expect(getByRole('textbox')).toHaveFocus();
  });

  it('should leave out text that is only spaces, and trim the rest', async () => {
    const { user, getByRole, onSubmit } = setup({ questions: [noticeQuestion, noteQuestion] });
    await user.click(getByRole('checkbox', { name: /Email/ }));
    await user.type(getByRole('textbox'), '  ');
    await user.click(getByRole('button', { name: 'Submit' }));
    await user.type(getByRole('textbox'), ' Hi ');
    await user.click(getByRole('button', { name: 'Submit' }));
    expect(onSubmit).toHaveBeenCalledWith({
      value: { notices: { selectedValues: ['email'] }, note: { selectedValues: [], text: 'Hi' } },
    });
  });

  it('should not type a held number key into the text box it opened', () => {
    const { getByRole } = setup({ questions: [refundQuestion, noteQuestion] });
    fireEvent.keyDown(getByRole('button', { name: /Only today/ }), { key: '2' });
    const input = getByRole('textbox');
    expect(fireEvent.keyDown(input, { key: '2', repeat: true })).toBe(false);
    fireEvent.keyDown(input, { key: '3' });
    expect(fireEvent.keyDown(input, { key: '3', repeat: true })).toBe(true);
  });

  it('should tell screen readers which checkbox is suggested', () => {
    const [option] = noticeQuestion.options!;
    const { getByRole } = setup({
      questions: [{ ...noticeQuestion, options: [{ ...option, isSuggested: true }] }],
    });
    expect(getByRole('checkbox', { name: 'Email the customer Suggested' })).toBeInTheDocument();
  });

  it.each([refundQuestion, noticeQuestion])(
    'should put Suggested and the description right after the title: $name',
    ({ name, title, selectionType }) => {
      const option = { value: 'a', title: 'Title', description: 'More', isSuggested: true };
      const { getByRole } = setup({
        questions: [{ name, title, selectionType, options: [option] }],
      });
      const role = selectionType === 'multiple' ? 'checkbox' : 'button';
      expect(getByRole(role, { name: /Title Suggested ?More/ })).toBeInTheDocument();
    },
  );

  it('should tell screen readers that a written answer is required', () => {
    const { getByRole } = setup({ questions: [{ ...noteQuestion, ...required }] });
    expect(getByRole('textbox')).toBeRequired();
  });

  describe('focus', () => {
    it('should not take focus when the card appears', () => {
      setup();
      expect(document.body).toHaveFocus();
    });

    it('should move to the first answer of the next question', async () => {
      const { user, getByRole, getAllByRole } = setup();
      await user.click(getByRole('button', { name: /Only today/ }));
      expect(getAllByRole('checkbox')[0]).toHaveFocus();
    });

    it('should move to the picked row on Back', async () => {
      const { user, getByRole } = setup();
      await user.click(getByRole('button', { name: /Let me pick/ }));
      await user.click(getByRole('button', { name: 'Previous question' }));
      expect(getByRole('button', { name: /Let me pick/ })).toHaveFocus();
    });

    it('should stay in the card while sending, then move to Try again if it fails', async () => {
      const onSubmit = jest.fn();
      const { getByRole, getByText } = renderWithTheme(
        <SendingQuestionnaire questions={[refundQuestion]} onSubmit={onSubmit} />,
      );
      const user = userEvent.setup();
      await user.click(getByRole('button', { name: /Only today/ }));
      expect(getByRole('group')).toHaveFocus();
      // unlike user.click, this leaves focus alone, as a failed request would
      act(() => {
        getByText('fail').click();
      });
      expect(getByRole('button', { name: 'Try again' })).toHaveFocus();
    });

    it('should leave focus alone if the user moved on while sending', async () => {
      const { getByRole, getByText } = renderWithTheme(
        <SendingQuestionnaire questions={[refundQuestion]} onSubmit={jest.fn()} />,
      );
      const user = userEvent.setup();
      await user.click(getByRole('button', { name: /Only today/ }));
      await user.click(getByRole('textbox', { name: 'chat' }));
      act(() => {
        getByText('finish').click();
      });
      expect(getByRole('textbox', { name: 'chat' })).toHaveFocus();
    });
  });

  it('should not type a number key into the text box the next question opens with', () => {
    const { getByRole } = setup({ questions: [refundQuestion, noteQuestion] });
    // focus has moved by the time the browser types the character, unless that is prevented
    expect(fireEvent.keyDown(getByRole('button', { name: /Only today/ }), { key: '2' })).toBe(
      false,
    );
    expect(getByRole('textbox')).toHaveFocus();
  });

  it('should leave number keys that pick nothing to the browser', () => {
    const { getByRole } = setup();
    expect(fireEvent.keyDown(getByRole('button', { name: /Only today/ }), { key: '9' })).toBe(true);
  });

  // a browser sends the second click of a double click to whatever is under the pointer by then
  describe('double click', () => {
    const optionalQuestions = [refundQuestion, noticeQuestion, noteQuestion];

    it('should not skip the next question too', () => {
      const { getByRole, getByText, onSubmit } = setup({ questions: optionalQuestions });
      fireEvent.click(getByRole('button', { name: 'Skip' }), { detail: 1 });
      fireEvent.click(getByRole('button', { name: 'Skip' }), { detail: 2 });
      expect(getByText('2 of 3')).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
      // a new press works
      fireEvent.mouseDown(getByRole('button', { name: 'Skip' }), { detail: 1 });
      fireEvent.click(getByRole('button', { name: 'Skip' }), { detail: 1 });
      expect(getByText('3 of 3')).toBeInTheDocument();
    });

    it('should not submit the next question too', () => {
      const { getByRole, getByText, onSubmit } = setup({
        questions: [noticeQuestion, noteQuestion],
      });
      fireEvent.click(getByRole('button', { name: 'Submit' }), { detail: 1 });
      fireEvent.click(getByRole('button', { name: 'Submit' }), { detail: 2 });
      expect(getByText('2 of 2')).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('should not pick a checkbox or select text in the next question', () => {
      const { getByRole } = setup();
      fireEvent.click(getByRole('button', { name: /Only today/ }), { detail: 1 });
      const checkbox = getByRole('checkbox', { name: 'Email the customer' });
      // false means the browser's own behaviour, selecting a word, was prevented
      expect(fireEvent.mouseDown(checkbox, { detail: 2 })).toBe(false);
      fireEvent.click(checkbox, { detail: 2 });
      expect(checkbox).not.toBeChecked();
    });

    it('should let fast presses on the arrows through', () => {
      const { getByRole, getByText } = setup({
        questions: optionalQuestions,
        defaultValue: { note: { selectedValues: [], text: 'Hi' }, ...allAnswers },
        status: 'error',
      });
      fireEvent.click(getByRole('button', { name: 'Previous question' }), { detail: 1 });
      fireEvent.click(getByRole('button', { name: 'Previous question' }), { detail: 2 });
      expect(getByText('1 of 3')).toBeInTheDocument();
    });
  });

  describe('sending', () => {
    it('should lock a single choice and spin on the picked row', () => {
      const { container, getAllByRole, getByRole } = setup({
        questions: [refundQuestion],
        defaultValue: refundAnswer,
        status: 'submitted',
      });
      getAllByRole('button').forEach((button) => expect(button).toBeDisabled());
      expect(getByRole('button', { name: /Only today/ })).toContainElement(
        getByRole('progressbar'),
      );
      expect(container).toMatchSnapshot();
    });

    it('should lock Something else and spin in its row', () => {
      const { getByRole } = setup({
        questions: [refundQuestion],
        defaultValue: { refund: { selectedValues: [], text: 'Hi' } },
        status: 'submitted',
      });
      const field = getByRole('textbox');
      expect(field).toBeDisabled();
      expect(field.closest('label')).toContainElement(getByRole('progressbar'));
    });

    it('should lock checkboxes, arrows and buttons', () => {
      const { getAllByRole } = setup({ defaultValue: allAnswers, status: 'submitted' });
      [...getAllByRole('button'), ...getAllByRole('checkbox')].forEach((control) =>
        expect(control).toBeDisabled(),
      );
    });

    it('should ignore number keys', async () => {
      const { user, getByRole, onSubmit } = setup({
        questions: [refundQuestion],
        defaultValue: refundAnswer,
        status: 'submitted',
      });
      getByRole('group').focus();
      await user.keyboard('2');
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('should send once when a row is pressed twice', async () => {
      const onSubmit = jest.fn();
      const { getByRole } = renderWithTheme(
        <SendingQuestionnaire questions={[refundQuestion]} onSubmit={onSubmit} />,
      );
      await userEvent.setup().dblClick(getByRole('button', { name: /Only today/ }));
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });

  describe('failed', () => {
    it('should keep the answers and send them again', async () => {
      const { container, user, getByRole, onSubmit } = setup({
        questions: [refundQuestion],
        defaultValue: refundAnswer,
        status: 'error',
      });
      expect(getByRole('alert')).toHaveTextContent('Your answer wasn’t sent. Try again.');
      expect(getByRole('button', { name: 'Skip' })).toBeInTheDocument();
      expect(container).toMatchSnapshot();
      await user.click(getByRole('button', { name: 'Try again' }));
      expect(onSubmit).toHaveBeenCalledWith({ value: refundAnswer });
    });

    it('should let the user pick another row', async () => {
      const { user, getByRole, onSubmit } = setup({
        questions: [refundQuestion],
        defaultValue: refundAnswer,
        status: 'error',
      });
      await user.click(getByRole('button', { name: /Let me pick/ }));
      expect(onSubmit).toHaveBeenCalledWith({ value: { refund: { selectedValues: ['pick'] } } });
    });
  });

  describe('answered and closed', () => {
    it('should summarise questions and answers', () => {
      const { container, queryByRole, getByText } = setup({
        questions: [...questions, noteQuestion],
        defaultValue: {
          ...refundAnswer,
          notices: { selectedValues: ['email', 'sms'], text: 'Call them' },
        },
        status: 'answered',
      });
      expect(queryByRole('button')).toBeNull();
      expect(getByText('Only today’s failed payments')).toBeInTheDocument();
      expect(getByText('Email the customer, SMS the customer, Call them')).toBeInTheDocument();
      expect(getByText('Skipped')).toBeInTheDocument();
      expect(container).toMatchSnapshot();
    });

    it('should become one line when closed', () => {
      const { container, queryByText, getByText, update } = setup({
        status: 'closed',
      });
      expect(getByText('Question closed: Ray no longer needs an answer')).toBeInTheDocument();
      expect(queryByText(refundQuestion.title)).toBeNull();
      expect(container).toMatchSnapshot();
      update({ closedText: 'No longer needed' });
      expect(getByText('No longer needed')).toBeInTheDocument();
    });
  });

  describe('announcements', () => {
    const getAnnouncements = (): string | undefined =>
      document.querySelector('[data-live-announcer]')?.textContent ?? undefined;

    it('should tell screen readers a picked row is being sent', () => {
      const { update } = setup({
        questions: [refundQuestion],
        defaultValue: refundAnswer,
      });
      update({ status: 'submitted' });
      expect(getAnnouncements()).toContain('Sending your answer');
    });

    it('should tell screen readers when the question closes', () => {
      const { update } = setup();
      update({ status: 'closed', closedText: 'Closed now' });
      expect(getAnnouncements()).toContain('Closed now');
    });

    it('should not announce a card that was already closed', () => {
      setup({ status: 'closed', closedText: 'Closed long ago' });
      expect(getAnnouncements() ?? '').not.toContain('Closed long ago');
    });
  });

  describe('text from an AI model', () => {
    it('should show markup as plain text', () => {
      const html = '<img src=x onerror=alert(1)>';
      const { container, getAllByText } = setup({
        questions: [
          {
            name: 'q',
            title: html,
            description: html,
            options: [{ value: 'a', title: html, description: html }],
          },
        ],
      });
      expect(getAllByText(html)).toHaveLength(4);
      expect(container.querySelector('img')).toBeNull();
    });

    it.each(['constructor', '__proto__'])('should accept a question named %s', async (name) => {
      const { user, getByRole, onSubmit } = setup({ questions: [{ ...refundQuestion, name }] });
      await user.click(getByRole('button', { name: /Only today/ }));
      const { value } = onSubmit.mock.calls[0][0];
      expect(Object.entries(value)).toEqual([[name, { selectedValues: ['today'] }]]);
    });

    it('should ask for a written answer when options is empty', () => {
      const { getByRole } = setup({ questions: [{ ...refundQuestion, options: [] }] });
      expect(getByRole('textbox', { name: refundQuestion.title })).toBeInTheDocument();
    });

    it('should render nothing for an empty list of questions', () => {
      const { queryByRole } = setup({ questions: [] });
      expect(queryByRole('group')).toBeNull();
    });
  });

  it('should follow value when controlled', async () => {
    const { user, getByRole, onChange } = setup({ questions: [noticeQuestion], value: {} });
    await user.click(getByRole('checkbox', { name: /SMS/ }));
    expect(onChange).toHaveBeenCalledWith({ value: { notices: { selectedValues: ['sms'] } } });
    expect(getByRole('checkbox', { name: /SMS/ })).not.toBeChecked();
  });

  it.each<[string, Partial<QuestionnaireProps>]>([
    ['single', {}],
    ['multiple', { defaultValue: refundAnswer }],
    ['text', { questions: [noteQuestion] }],
    ['failed', { defaultValue: allAnswers, status: 'error' }],
    ['answered', { defaultValue: allAnswers, status: 'answered' }],
    ['closed', { status: 'closed' }],
  ])('should pass accessibility checks: %s', async (_, props) => {
    const { container } = setup(props);
    await assertAccessible(container);
  });

  it('should set testID and analytics attributes', () => {
    const { getByTestId } = setup({ testID: 'card', 'data-analytics-name': 'refund' });
    expect(getByTestId('card')).toHaveAttribute('data-analytics-name', 'refund');
  });
});
