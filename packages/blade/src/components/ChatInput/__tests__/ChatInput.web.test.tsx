import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { ChatInput } from '../index';
import { BladeProvider } from '~components/BladeProvider';
import { ArrowRightIcon, ArrowUpIcon, PaperclipIcon, PlusIcon } from '~components/Icons';
import { MenuItem, MenuOverlay } from '~components/Menu';
import { Tag } from '~components/Tag';
import { Tooltip, TooltipInteractiveWrapper } from '~components/Tooltip';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';
import { bladeTheme } from '~tokens/theme';

const accessibilityLabel = 'Chat input';

// the first path of an icon, to tell icons apart
const getIconPath = (element: Element): string | null | undefined =>
  element.querySelector('svg path')?.getAttribute('d');
const renderIconPath = (icon: React.ReactElement): string | null | undefined =>
  getIconPath(renderWithTheme(icon).container);

describe('<ChatInput />', () => {
  beforeAll(() => {
    // jsdom has no scrollTo; the file preview strip scrolls to new files
    Element.prototype.scrollTo = jest.fn();
  });

  it('should render ChatInput', () => {
    const { container } = renderWithTheme(
      <ChatInput placeholder="Ask a question..." accessibilityLabel={accessibilityLabel} />,
    );
    expect(container).toMatchSnapshot();
  });

  it('should call onSubmit with value when submit button is clicked', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();

    const { getByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} onSubmit={onSubmit} />,
    );

    const textarea = getByRole('textbox', { name: accessibilityLabel });
    await user.type(textarea, 'Hello world');

    const submitButton = getByRole('button', { name: 'Send' });
    await user.click(submitButton);

    expect(onSubmit).toHaveBeenCalledWith({ value: 'Hello world', fileList: [] });
  });

  it('should call onSubmit when Enter is pressed and NOT submit on Shift+Enter', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();

    const { getByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} onSubmit={onSubmit} />,
    );

    const textarea = getByRole('textbox', { name: accessibilityLabel });
    await user.type(textarea, 'Hello{shift>}{enter}{/shift}');
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(textarea, '{enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('shows Send as a disabled secondary button while empty, and black once there is text', async () => {
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(<ChatInput accessibilityLabel={accessibilityLabel} />);
    const send = getByRole('button', { name: 'Send' });
    const emptyBackground = getComputedStyle(send).backgroundColor;

    expect(send).toBeVisible();
    expect(send).toBeDisabled();

    await user.type(getByRole('textbox', { name: accessibilityLabel }), 'Hi');
    expect(getByRole('button', { name: 'Send' })).toBeEnabled();
    expect(getComputedStyle(getByRole('button', { name: 'Send' })).backgroundColor).not.toBe(
      emptyBackground,
    );

    await user.clear(getByRole('textbox', { name: accessibilityLabel }));
    expect(getComputedStyle(getByRole('button', { name: 'Send' })).backgroundColor).toBe(
      emptyBackground,
    );
  });

  it('sends nothing when the empty Send is clicked', async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    const { getByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} onSubmit={onSubmit} />,
    );

    await user.click(getByRole('button', { name: 'Send' }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('points the Send arrow up by default, and right with sendIconDirection="right"', () => {
    const { getByRole, unmount } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} />,
    );
    expect(getIconPath(getByRole('button', { name: 'Send' }))).toBe(
      renderIconPath(<ArrowUpIcon />),
    );
    unmount();

    renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} sendIconDirection="right" />,
    );
    expect(getIconPath(screen.getByRole('button', { name: 'Send' }))).toBe(
      renderIconPath(<ArrowRightIcon />),
    );
  });

  it('shows Send disabled while the input is disabled, in both rows', () => {
    const { getAllByRole } = renderWithTheme(
      <>
        <ChatInput accessibilityLabel="Medium" defaultValue="Hi" isDisabled />
        <ChatInput accessibilityLabel="Small" variant="compact" defaultValue="Hi" isDisabled />
      </>,
    );
    const sends = getAllByRole('button', { name: 'Send' });
    expect(sends).toHaveLength(2);
    sends.forEach((send) => expect(send).toBeDisabled());
  });

  it('should keep submit button disabled when a file is in error state', () => {
    const file = new File(['content'], 'test.png', { type: 'image/png' });
    Object.assign(file, { id: 'file-1', status: 'error' });

    const { getByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} fileList={[file as never]} />,
    );

    expect(getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('should enable submit button when files exist and none are in error state', () => {
    const file = new File(['content'], 'test.png', { type: 'image/png' });
    Object.assign(file, { id: 'file-1', status: 'success' });

    const { getByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} fileList={[file as never]} />,
    );

    expect(getByRole('button', { name: 'Send' })).toBeEnabled();
  });

  it('should show stop button when isGenerating is true and call onStop', async () => {
    const user = userEvent.setup();
    const onStop = jest.fn();

    const { getByRole, queryByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} isGenerating onStop={onStop} />,
    );

    expect(queryByRole('button', { name: 'Send' })).toBeNull();
    const stopButton = getByRole('button', { name: 'Stop' });
    await user.click(stopButton);
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('should show ghost suggestion and accept it via Tab key', async () => {
    const user = userEvent.setup();
    const onSuggestionAccept = jest.fn();
    const suggestions = ['Show me recent transactions'];

    const { getByRole, getByText } = renderWithTheme(
      <ChatInput
        accessibilityLabel={accessibilityLabel}
        suggestions={suggestions}
        onSuggestionAccept={onSuggestionAccept}
      />,
    );

    expect(getByText('Show me recent transactions')).toBeTruthy();

    const textarea = getByRole('textbox', { name: accessibilityLabel });
    await user.click(textarea);
    await user.keyboard('{Tab}');

    expect(onSuggestionAccept).toHaveBeenCalledWith({ suggestion: suggestions[0] });
    expect(textarea).toHaveValue(suggestions[0]);
  });

  it('should call onFileRemove when a file is removed from preview', async () => {
    const user = userEvent.setup();
    const onFileRemove = jest.fn();

    const file = new File(['content'], 'test.png', { type: 'image/png' });
    Object.assign(file, { id: 'file-1' });

    const { getByRole } = renderWithTheme(
      <ChatInput
        accessibilityLabel={accessibilityLabel}
        fileList={[file as never]}
        onFileRemove={onFileRemove}
      />,
    );

    const removeButton = getByRole('button', { name: /remove/i });
    await user.click(removeButton);

    expect(onFileRemove).toHaveBeenCalledWith({
      file: expect.objectContaining({ name: 'test.png' }),
    });
  });

  it('should accept testID', () => {
    const { getByTestId } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} testID="chat-input-test" />,
    );
    expect(getByTestId('chat-input-test')).toBeTruthy();
  });

  it('should not have accessibility violations', async () => {
    const { container } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} placeholder="Ask a question..." />,
    );
    await assertAccessible(container);
  });

  describe('status', () => {
    it('shows Stop while streaming and calls onStop', async () => {
      const user = userEvent.setup();
      const onStop = jest.fn();
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} status="streaming" onStop={onStop} />,
      );
      await user.click(getByRole('button', { name: 'Stop' }));
      expect(onStop).toHaveBeenCalledTimes(1);
    });

    it('disables Stop and warns in development when there is no onStop', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} status="streaming" />,
      );
      expect(getByRole('button', { name: 'Stop' })).toBeDisabled();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('`onStop` is not set'));
      warn.mockRestore();
    });

    it('lets status win over isGenerating', () => {
      const { queryByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          isGenerating
          status="ready"
          defaultValue="Hi"
        />,
      );
      expect(queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument();
      expect(queryByRole('button', { name: 'Send' })).toBeInTheDocument();
    });

    it('shows Stop while submitted, so the request can be cancelled before it streams', async () => {
      const user = userEvent.setup();
      const onStop = jest.fn();
      const { getByRole, queryByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} status="submitted" onStop={onStop} />,
      );
      expect(queryByRole('button', { name: 'Sending' })).not.toBeInTheDocument();
      await user.click(getByRole('button', { name: 'Stop' }));
      expect(onStop).toHaveBeenCalledTimes(1);
    });

    it('disables Retry and warns in development when there is no onSubmit', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} status="error" defaultValue="Hi" />,
      );
      expect(getByRole('button', { name: 'Retry' })).toBeDisabled();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('`onSubmit` is not set'));
      warn.mockRestore();
    });

    it('does not send again on Enter while submitted', () => {
      const onSubmit = jest.fn();
      const { getByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          status="submitted"
          defaultValue="Refund pay_123"
          onSubmit={onSubmit}
        />,
      );
      fireEvent.keyDown(getByRole('textbox', { name: accessibilityLabel }), { key: 'Enter' });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('shows Retry on error, which sends again', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();
      const { getByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          status="error"
          defaultValue="Refund pay_123"
          onSubmit={onSubmit}
        />,
      );
      await user.click(getByRole('button', { name: 'Retry' }));
      expect(onSubmit).toHaveBeenCalledWith({ value: 'Refund pay_123', fileList: [] });
    });

    it('retries the message that failed, even after the product cleared the box', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();
      const Parent = (): React.ReactElement => {
        const [text, setText] = React.useState('');
        const [status, setStatus] = React.useState<'ready' | 'error'>('ready');
        return (
          <ChatInput
            accessibilityLabel={accessibilityLabel}
            value={text}
            onChange={({ value }) => setText(value)}
            status={status}
            onSubmit={(message) => {
              onSubmit(message);
              setText('');
              setStatus('error');
            }}
          />
        );
      };
      const { getByRole } = renderWithTheme(<Parent />);
      await user.type(getByRole('textbox', { name: accessibilityLabel }), 'Refund pay_123{enter}');
      expect(getByRole('textbox', { name: accessibilityLabel })).toHaveValue('');
      const retry = getByRole('button', { name: 'Retry' });
      expect(retry).toBeEnabled();
      await user.click(retry);
      expect(onSubmit).toHaveBeenCalledTimes(2);
      expect(onSubmit).toHaveBeenLastCalledWith({ value: 'Refund pay_123', fileList: [] });
    });
  });

  describe('clearOnSubmit', () => {
    it('leaves the text alone by default, even for an async handler', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn(() => Promise.resolve());
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onSubmit={onSubmit} />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      await user.type(textarea, 'Hello{enter}');
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(textarea).toHaveValue('Hello');
    });

    it('clears the text once the promise resolves', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn(() => Promise.resolve());
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onSubmit={onSubmit} clearOnSubmit />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      await user.type(textarea, 'Hello{enter}');
      await waitFor(() => expect(textarea).toHaveValue(''));
    });

    it('keeps text typed while the request was in flight', async () => {
      const user = userEvent.setup();
      let resolveSend: () => void = () => undefined;
      const onSubmit = jest.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveSend = resolve;
          }),
      );
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onSubmit={onSubmit} clearOnSubmit />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      await user.type(textarea, 'First{enter}');
      await user.type(textarea, ' and more');
      resolveSend();
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(textarea).toHaveValue('First and more');
    });

    it('leaves a controlled value to the product', async () => {
      const onChange = jest.fn();
      const { getByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          value="Hello"
          onChange={onChange}
          onSubmit={() => Promise.resolve({ ok: true })}
          clearOnSubmit
        />,
      );
      fireEvent.keyDown(getByRole('textbox', { name: accessibilityLabel }), { key: 'Enter' });
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(onChange).not.toHaveBeenCalled();
    });

    it('keeps the text when the promise rejects', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn(() => Promise.reject(new Error('failed')));
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onSubmit={onSubmit} clearOnSubmit />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      await user.type(textarea, 'Hello{enter}');
      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
      expect(textarea).toHaveValue('Hello');
    });

    it('warns in development when clearOnSubmit gets no promise', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const user = userEvent.setup();
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onSubmit={jest.fn()} clearOnSubmit />,
      );
      await user.type(getByRole('textbox', { name: accessibilityLabel }), 'Hello{enter}');
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('did not return a promise'));
      warn.mockRestore();
    });

    it('never clears the text for a plain function', async () => {
      const user = userEvent.setup();
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onSubmit={jest.fn()} clearOnSubmit />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      await user.type(textarea, 'Hello{enter}');
      expect(textarea).toHaveValue('Hello');
    });
  });

  it('does not send while an input method editor is composing', () => {
    const onSubmit = jest.fn();
    const { getByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} defaultValue="ni" onSubmit={onSubmit} />,
    );
    fireEvent.keyDown(getByRole('textbox', { name: accessibilityLabel }), {
      key: 'Enter',
      isComposing: true,
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('renders header content above the text', () => {
    const { getByText } = renderWithTheme(
      <ChatInput
        accessibilityLabel={accessibilityLabel}
        header={<Tag onDismiss={jest.fn()}>pay_Qx81Lm2</Tag>}
      />,
    );
    expect(getByText('pay_Qx81Lm2')).toBeInTheDocument();
  });

  it('opens actionMenu from the + button', async () => {
    const user = userEvent.setup();
    const { getByRole, findByText } = renderWithTheme(
      <ChatInput
        accessibilityLabel={accessibilityLabel}
        actionMenu={
          <MenuOverlay>
            <MenuItem title="Upload files" />
          </MenuOverlay>
        }
      />,
    );
    await user.click(getByRole('button', { name: 'Add to chat' }));
    expect(await findByText('Upload files')).toBeInTheDocument();
  });

  it('lets an actionMenu item open the file picker', async () => {
    const user = userEvent.setup();
    const { getByRole, findByText, container } = renderWithTheme(
      <ChatInput
        accessibilityLabel={accessibilityLabel}
        actionMenu={({ openFilePicker }) => (
          <MenuOverlay>
            <MenuItem title="Upload files" onClick={openFilePicker} />
          </MenuOverlay>
        )}
      />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const clickSpy = jest.spyOn(input, 'click');
    await user.click(getByRole('button', { name: 'Add to chat' }));
    await user.click(await findByText('Upload files'));
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  describe('file button', () => {
    it('is a paperclip on the left of its own toolbar row in the default variant', () => {
      const { getByRole } = renderWithTheme(<ChatInput accessibilityLabel={accessibilityLabel} />);
      const attach = getByRole('button', { name: 'Attach file' });
      expect(getIconPath(attach)).toBe(renderIconPath(<PaperclipIcon />));
      expect(attach.parentElement).not.toContainElement(getByRole('button', { name: 'Send' }));
    });

    it.each([
      ['compact', { variant: 'compact' as const }],
      ['floating', { variant: 'floating' as const }],
    ])(
      'is a paperclip on the right, with Send, when it shares the row with the text (%s)',
      (_, layoutProps) => {
        const { getByRole } = renderWithTheme(
          <ChatInput accessibilityLabel={accessibilityLabel} {...layoutProps} />,
        );
        const attach = getByRole('button', { name: 'Attach file' });
        expect(getIconPath(attach)).toBe(renderIconPath(<PaperclipIcon />));
        expect(attach.parentElement).toContainElement(getByRole('button', { name: 'Send' }));
      },
    );

    it('sits before the mic and Send in the one-row variant', () => {
      const { getAllByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          variant="compact"
          onVoiceInput={jest.fn()}
        />,
      );
      expect(getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
        'Attach file',
        'Voice input',
        'Send',
      ]);
    });

    it('is a "+" on the left when it opens actionMenu', () => {
      const { getByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          actionMenu={
            <MenuOverlay>
              <MenuItem title="Upload files" />
            </MenuOverlay>
          }
        />,
      );
      const add = getByRole('button', { name: 'Add to chat' });
      expect(getIconPath(add)).toBe(renderIconPath(<PlusIcon />));
      expect(add.parentElement).not.toContainElement(getByRole('button', { name: 'Send' }));
    });
  });

  it('keeps pasted text when the clipboard also has a file', () => {
    const onFileChange = jest.fn();
    const { getByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} onFileChange={onFileChange} />,
    );
    const textarea = getByRole('textbox', { name: accessibilityLabel });
    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
    Object.assign(pasteEvent, {
      clipboardData: {
        files: [new File(['x'], 'cells.png', { type: 'image/png' })],
        getData: (type: string) => (type === 'text/plain' ? 'A1\tB1' : ''),
      },
    });
    textarea.dispatchEvent(pasteEvent);
    expect(pasteEvent.defaultPrevented).toBe(false);
    expect(onFileChange).toHaveBeenCalledTimes(1);
  });

  describe('slash commands', () => {
    const commands = [
      { value: 'refund', title: 'refund', description: 'Refund a payment' },
      { value: 'report', title: 'report' },
      { value: 'link', title: 'resend-link' },
    ];

    it('filters the list as you type and picks with the keyboard', async () => {
      const user = userEvent.setup();
      const onCommandSelect = jest.fn();
      const onSubmit = jest.fn();
      const { getByRole, getAllByRole, queryByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          commands={commands}
          onCommandSelect={onCommandSelect}
          onSubmit={onSubmit}
        />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      await user.type(textarea, '/re');
      expect(getByRole('listbox', { name: 'Commands' })).toBeInTheDocument();
      expect(getAllByRole('option')).toHaveLength(3);

      await user.type(textarea, 'p');
      expect(getAllByRole('option')).toHaveLength(1);
      expect(textarea).toHaveAttribute('aria-activedescendant');

      await user.keyboard('{Enter}');
      expect(onCommandSelect).toHaveBeenCalledWith({ value: 'report' });
      expect(onSubmit).not.toHaveBeenCalled();
      expect(textarea).toHaveValue('');
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('points the text box at the list, and Tab closes it without picking', async () => {
      const user = userEvent.setup();
      const onCommandSelect = jest.fn();
      const { getByRole, queryByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          commands={commands}
          onCommandSelect={onCommandSelect}
        />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      expect(textarea).toHaveAttribute('aria-haspopup', 'listbox');
      expect(textarea).not.toHaveAttribute('aria-expanded');
      expect(textarea).not.toHaveAttribute('aria-controls');
      await user.type(textarea, '/re');
      expect(textarea).toHaveAttribute('aria-controls', getByRole('listbox').id);
      expect(textarea).toHaveAttribute('aria-activedescendant');
      await user.keyboard('{Tab}');
      expect(queryByRole('listbox')).not.toBeInTheDocument();
      expect(onCommandSelect).not.toHaveBeenCalled();
    });

    it('has no accessibility violations with the list open', async () => {
      const user = userEvent.setup();
      const { getByRole, container } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} commands={commands} />,
      );
      await user.type(getByRole('textbox', { name: accessibilityLabel }), '/');
      await assertAccessible(container);
    });

    it('shows each title with a slash in front', async () => {
      const user = userEvent.setup();
      const { getByRole, getByText } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} commands={commands} />,
      );
      await user.type(getByRole('textbox', { name: accessibilityLabel }), '/');
      expect(getByText('/refund')).toBeInTheDocument();
      expect(getByText('/resend-link')).toBeInTheDocument();
    });

    it('closes when the text box loses focus and opens again on focus', async () => {
      const user = userEvent.setup();
      const { getByRole, queryByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} commands={commands} />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      await user.type(textarea, '/re');
      expect(getByRole('listbox')).toBeInTheDocument();
      fireEvent.blur(textarea);
      expect(queryByRole('listbox')).not.toBeInTheDocument();
      expect(textarea).not.toHaveAttribute('aria-activedescendant');
      fireEvent.focus(textarea);
      expect(getByRole('listbox')).toBeInTheDocument();
    });

    it('warns in development when commands has no onCommandSelect', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      renderWithTheme(<ChatInput accessibilityLabel={accessibilityLabel} commands={commands} />);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('`onCommandSelect` is not'));
      warn.mockRestore();
    });

    it('adds a new line on Shift+Enter instead of picking a command', async () => {
      const user = userEvent.setup();
      const onCommandSelect = jest.fn();
      const { getByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          commands={commands}
          onCommandSelect={onCommandSelect}
        />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      await user.type(textarea, '/re');
      await user.keyboard('{Shift>}{Enter}{/Shift}');
      expect(onCommandSelect).not.toHaveBeenCalled();
      expect(textarea).toHaveValue('/re\n');
    });

    it('closes on Escape', async () => {
      const user = userEvent.setup();
      const { getByRole, queryByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} commands={commands} />,
      );
      await user.type(getByRole('textbox', { name: accessibilityLabel }), '/');
      expect(getByRole('listbox')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('opens again for a new slash after it was closed with Escape', async () => {
      const user = userEvent.setup();
      const { getByRole, queryByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} commands={commands} />,
      );
      const textarea = getByRole('textbox', { name: accessibilityLabel });
      await user.type(textarea, '/');
      await user.keyboard('{Escape}');
      expect(queryByRole('listbox')).not.toBeInTheDocument();
      await user.keyboard('{Backspace}');
      await user.type(textarea, '/');
      expect(getByRole('listbox')).toBeInTheDocument();
    });

    it('only opens for a slash at the start', async () => {
      const user = userEvent.setup();
      const { getByRole, queryByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} commands={commands} />,
      );
      await user.type(getByRole('textbox', { name: accessibilityLabel }), 'pay /re');
      expect(queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('file limits and drop', () => {
    const makeFile = (name: string, bytes: number, type = 'image/png'): File =>
      new File(['x'.repeat(bytes)], name, { type });

    it('rejects files over maxSize and reports them', () => {
      const onFileError = jest.fn();
      const onFileChange = jest.fn();
      const { container } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          maxSize={10}
          onFileError={onFileError}
          onFileChange={onFileChange}
        />,
      );
      const input = container.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, {
        target: { files: [makeFile('big.png', 20), makeFile('ok.png', 5)] },
      });
      expect(onFileError).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'maxSize',
          message: 'big.png is larger than 10 bytes',
        }),
      );
      expect(onFileChange).toHaveBeenCalledTimes(1);
      expect(onFileChange.mock.calls[0][0].fileList.map((f: File) => f.name)).toEqual(['ok.png']);
    });

    it('stops at maxCount', () => {
      const onFileError = jest.fn();
      const onFileChange = jest.fn();
      const { container } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          maxCount={1}
          onFileError={onFileError}
          onFileChange={onFileChange}
        />,
      );
      const input = container.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [makeFile('a.png', 1), makeFile('b.png', 1)] } });
      expect(onFileError).toHaveBeenCalledWith(expect.objectContaining({ code: 'maxCount' }));
      expect(onFileChange.mock.calls[0][0].fileList).toHaveLength(1);
    });

    it('reports file errors after the accepted files, so they are not cleared', () => {
      const calls: string[] = [];
      const { container } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          maxCount={1}
          onFileChange={() => calls.push('change')}
          onFileError={() => calls.push('error')}
        />,
      );
      const input = container.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [makeFile('a.png', 1), makeFile('b.png', 1)] } });
      expect(calls).toEqual(['change', 'error']);
    });

    it('applies accept to pasted files too', () => {
      const onFileError = jest.fn();
      const onFileChange = jest.fn();
      const { getByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          accept="image/*"
          onFileError={onFileError}
          onFileChange={onFileChange}
        />,
      );
      fireEvent.paste(getByRole('textbox', { name: accessibilityLabel }), {
        clipboardData: { files: [makeFile('notes.txt', 1, 'text/plain')] },
      });
      expect(onFileError).toHaveBeenCalledWith(expect.objectContaining({ code: 'accept' }));
      expect(onFileChange).not.toHaveBeenCalled();
    });

    it('adds files dropped on the input', () => {
      const onFileChange = jest.fn();
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onFileChange={onFileChange} />,
      );
      const card = getByRole('textbox', { name: accessibilityLabel }).closest(
        '[data-blade-component="base-box"]',
      ) as HTMLElement;
      const dataTransfer = { types: ['Files'], files: [makeFile('drop.png', 1)] };
      fireEvent.dragEnter(card, { dataTransfer });
      fireEvent.drop(card, { dataTransfer });
      expect(onFileChange).toHaveBeenCalledTimes(1);
    });

    it('hides the drop overlay even when the last dragleave has no file types', () => {
      const { getByRole, queryByText } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} dropTarget="page" />,
      );
      expect(getByRole('textbox', { name: accessibilityLabel })).toBeInTheDocument();
      fireEvent.dragEnter(window, { dataTransfer: { types: ['Files'], files: [] } });
      expect(queryByText('Drop files to attach')).toBeInTheDocument();
      fireEvent.dragLeave(window, { dataTransfer: null });
      expect(queryByText('Drop files to attach')).not.toBeInTheDocument();
    });

    it.each([
      ['the drag is cancelled (dragend)', 'dragEnd'],
      ['the mouse moves after the drag', 'mouseMove'],
    ] as const)('hides the drop overlay when %s, with no dragleave', (_, endEvent) => {
      const { getByRole, queryByText } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} />,
      );
      const card = getByRole('textbox', { name: accessibilityLabel }).closest(
        '[data-blade-component="base-box"]',
      ) as HTMLElement;
      fireEvent.dragEnter(card, { dataTransfer: { types: ['Files'], files: [] } });
      expect(queryByText('Drop files to attach')).toBeInTheDocument();
      fireEvent[endEvent](window);
      expect(queryByText('Drop files to attach')).not.toBeInTheDocument();
    });

    it('ignores drags that start on the page, such as an image in the page', () => {
      const onFileChange = jest.fn();
      const { getByRole, queryByText } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onFileChange={onFileChange} />,
      );
      const card = getByRole('textbox', { name: accessibilityLabel }).closest(
        '[data-blade-component="base-box"]',
      ) as HTMLElement;
      // Chrome marks an image dragged from the page as carrying files, but the drop has none
      const dataTransfer = { types: ['text/uri-list', 'Files'], files: [] };
      fireEvent.dragStart(window);
      fireEvent.dragEnter(card, { dataTransfer });
      expect(queryByText('Drop files to attach')).not.toBeInTheDocument();
      fireEvent.drop(card, { dataTransfer });
      fireEvent.dragEnd(window);
      expect(onFileChange).not.toHaveBeenCalled();

      // a file dragged in from outside the page afterwards still shows the overlay
      fireEvent.dragEnter(card, { dataTransfer: { types: ['Files'], files: [] } });
      expect(queryByText('Drop files to attach')).toBeInTheDocument();
    });

    it('keeps the drop overlay when the parent re-renders mid-drag', () => {
      const Parent = (): React.ReactElement => {
        const [renders, setRenders] = React.useState(0);
        return (
          <>
            <button type="button" onClick={() => setRenders(renders + 1)}>
              Re-render
            </button>
            <ChatInput
              accessibilityLabel={accessibilityLabel}
              dropTarget="page"
              // a new function every render, like most product code
              onFileChange={() => renders}
            />
          </>
        );
      };
      const { getByRole, queryByText } = renderWithTheme(<Parent />);
      fireEvent.dragEnter(window, { dataTransfer: { types: ['Files'], files: [] } });
      fireEvent.click(getByRole('button', { name: 'Re-render' }));
      expect(queryByText('Drop files to attach')).toBeInTheDocument();
    });

    it('adds files dropped anywhere on the page with dropTarget="page"', () => {
      const onFileChange = jest.fn();
      renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          dropTarget="page"
          onFileChange={onFileChange}
        />,
      );
      const dataTransfer = { types: ['Files'], files: [makeFile('drop.png', 1)] };
      fireEvent.drop(window, { dataTransfer });
      expect(onFileChange).toHaveBeenCalledTimes(1);
    });

    it('ignores dropped files with dropTarget="none"', () => {
      const onFileChange = jest.fn();
      const { getByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          dropTarget="none"
          onFileChange={onFileChange}
        />,
      );
      const card = getByRole('textbox', { name: accessibilityLabel }).closest(
        '[data-blade-component="base-box"]',
      ) as HTMLElement;
      const dataTransfer = { types: ['Files'], files: [makeFile('drop.png', 1)] };
      fireEvent.dragEnter(card, { dataTransfer });
      fireEvent.drop(card, { dataTransfer });
      expect(onFileChange).not.toHaveBeenCalled();
    });

    it('takes no dropped files when showFileUpload is false, but still takes pasted ones', () => {
      const onFileChange = jest.fn();
      renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          showFileUpload={false}
          onFileChange={onFileChange}
        />,
      );
      const textarea = screen.getByRole('textbox', { name: accessibilityLabel });
      fireEvent.paste(textarea, { clipboardData: { files: [makeFile('paste.png', 1)] } });
      expect(onFileChange).toHaveBeenCalledTimes(1);
      const card = textarea.closest('[data-blade-component="base-box"]')!;
      const dataTransfer = { types: ['Files'], files: [makeFile('drop.png', 1)] };
      fireEvent.dragEnter(card, { dataTransfer });
      fireEvent.drop(card, { dataTransfer });
      expect(onFileChange).toHaveBeenCalledTimes(1);
    });

    it('lets an explicit dropTarget turn dropping back on with showFileUpload false', () => {
      const onFileChange = jest.fn();
      renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          showFileUpload={false}
          dropTarget="page"
          onFileChange={onFileChange}
        />,
      );
      fireEvent.drop(window, {
        dataTransfer: { types: ['Files'], files: [makeFile('drop.png', 1)] },
      });
      expect(onFileChange).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['showFileUpload={false}', { showFileUpload: false }, false],
      ['the deprecated hideFileUpload', { hideFileUpload: true }, false],
      ['showFileUpload over hideFileUpload', { showFileUpload: true, hideFileUpload: true }, true],
    ] as const)('shows the "+" button according to %s', (_, props, isShown) => {
      renderWithTheme(<ChatInput accessibilityLabel={accessibilityLabel} {...props} />);
      expect(screen.queryByRole('button', { name: 'Attach file' }) !== null).toBe(isShown);
    });

    it('ignores drags without files', () => {
      const onFileChange = jest.fn();
      renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          dropTarget="page"
          onFileChange={onFileChange}
        />,
      );
      fireEvent.drop(window, { dataTransfer: { types: ['text/plain'], files: [] } });
      expect(onFileChange).not.toHaveBeenCalled();
    });
  });

  describe('ambient border', () => {
    it('renders only when showAmbientBorder is set and the input is usable', () => {
      const ring = '[data-blade-component="chat-input-ambient-border"]';
      const { container } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} showAmbientBorder />,
      );
      expect(container.querySelector(ring)).toBeInTheDocument();

      const { container: disabledContainer } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} showAmbientBorder isDisabled />,
      );
      expect(disabledContainer.querySelector(ring)).not.toBeInTheDocument();
    });
  });

  it('opens a single-file picker when only one file may be attached', () => {
    const { container } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} maxCount={1} />,
    );
    expect(container.querySelector('input[type="file"]')).not.toHaveAttribute('multiple');
    const { container: many } = renderWithTheme(<ChatInput accessibilityLabel="Many files" />);
    expect(many.querySelector('input[type="file"]')).toHaveAttribute('multiple');
  });

  describe('tooltips', () => {
    // tooltips open after the long delay, so the icons don't flash tooltips on the way past
    const tooltipDelay = bladeTheme.motion.delay.long;
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const expectTooltipOnHover = async (name: string, text = name): Promise<void> => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.hover(screen.getByRole('button', { name }));
      act(() => {
        jest.advanceTimersByTime(tooltipDelay);
      });
      expect(await screen.findByRole('tooltip')).toHaveTextContent(text);
      await user.unhover(screen.getByRole('button', { name }));
      await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
    };

    it('names Send, the "+" and the mic on hover, with the same text as their names', async () => {
      renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          defaultValue="Hi"
          onVoiceInput={jest.fn()}
        />,
      );
      await expectTooltipOnHover('Send');
      await expectTooltipOnHover('Attach file');
      await expectTooltipOnHover('Voice input');
    });

    it('says "Add to chat" on the "+" when it opens actionMenu', async () => {
      renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          actionMenu={
            <MenuOverlay>
              <MenuItem title="Upload files" />
            </MenuOverlay>
          }
        />,
      );
      await expectTooltipOnHover('Add to chat');
    });

    it('names Stop and Retry on hover', async () => {
      const { unmount } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} status="streaming" onStop={jest.fn()} />,
      );
      await expectTooltipOnHover('Stop');
      unmount();

      renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          defaultValue="Hi"
          status="error"
          onSubmit={jest.fn()}
        />,
      );
      await expectTooltipOnHover('Retry');
    });

    it('waits 2 s on hover before it opens', async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      renderWithTheme(<ChatInput accessibilityLabel={accessibilityLabel} defaultValue="Hi" />);
      await user.hover(screen.getByRole('button', { name: 'Send' }));
      act(() => {
        jest.advanceTimersByTime(tooltipDelay - 100);
      });
      expect(screen.queryByRole('tooltip')).toBeNull();
      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Send');
    });

    it("keeps the long wait to the icon buttons, so a header tooltip opens after Blade's delay", async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          defaultValue="Hi"
          header={
            <Tooltip content="Payment pay_123">
              <TooltipInteractiveWrapper>
                <Tag onDismiss={jest.fn()}>Payment</Tag>
              </TooltipInteractiveWrapper>
            </Tooltip>
          }
        />,
      );

      // BladeProvider's 300 ms, not the icon buttons' 2 s
      await user.hover(screen.getByText('Payment'));
      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Payment pay_123');
      await user.unhover(screen.getByText('Payment'));
      await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());

      // Send still waits the full 2 s
      await user.hover(screen.getByRole('button', { name: 'Send' }));
      act(() => {
        jest.advanceTimersByTime(tooltipDelay - 100);
      });
      expect(screen.queryByRole('tooltip')).toBeNull();
      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Send');
    });

    it('shows the tooltip on keyboard focus too', async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      renderWithTheme(<ChatInput accessibilityLabel={accessibilityLabel} defaultValue="Hi" />);
      await user.tab();
      await user.tab();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Send' })).toHaveFocus();
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Send');
    });
  });

  describe('voice input', () => {
    it('shows a mic only when onVoiceInput is passed, and calls it on click', async () => {
      const user = userEvent.setup();
      const onVoiceInput = jest.fn();
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onVoiceInput={onVoiceInput} />,
      );
      await user.click(getByRole('button', { name: 'Voice input' }));
      expect(onVoiceInput).toHaveBeenCalledTimes(1);

      const { container } = renderWithTheme(<ChatInput accessibilityLabel="Without voice" />);
      expect(container.querySelector('button[aria-label="Voice input"]')).toBeNull();
    });

    it('keeps the mic just before Send, and does not move it, while the box is empty', () => {
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onVoiceInput={jest.fn()} />,
      );
      const mic = getByRole('button', { name: 'Voice input' });
      const send = getByRole('button', { name: 'Send' });
      // mic and Send sit side by side in one group, the mic first
      expect(mic.parentElement).toBe(send.parentElement);
      const group = Array.from(send.parentElement?.children ?? []);
      expect(group.indexOf(mic)).toBe(group.indexOf(send) - 1);
      expect(mic.parentElement).not.toHaveStyle({ transform: 'translateX(40px)' });
    });

    it('disables the mic with the input', () => {
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} onVoiceInput={jest.fn()} isDisabled />,
      );
      expect(getByRole('button', { name: 'Voice input' })).toBeDisabled();
    });

    it('sits next to Send in the one-row variant', () => {
      const { getByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          variant="compact"
          defaultValue="Hi"
          onVoiceInput={jest.fn()}
        />,
      );
      expect(getByRole('button', { name: 'Voice input' })).toBeInTheDocument();
      expect(getByRole('button', { name: 'Send' })).toBeInTheDocument();
    });
  });

  it('shows help text under the box and describes the text box with it', () => {
    const helpText = 'Ray is AI and can make mistakes. Please check important information';
    const { getByRole, getByText } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} helpText={helpText} />,
    );
    const hint = getByText(helpText);
    const describedBy = getByRole('textbox', { name: accessibilityLabel }).getAttribute(
      'aria-describedby',
    );
    expect(describedBy).toBeTruthy();
    expect(hint.closest(`[id="${describedBy}"]`)).toBeInTheDocument();
  });

  it('renders the compact size with the paperclip and Send in one row', () => {
    const { getByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} variant="compact" defaultValue="Hi" />,
    );
    expect(getByRole('button', { name: 'Attach file' })).toBeInTheDocument();
    expect(getByRole('button', { name: 'Send' })).toBeInTheDocument();
  });

  it('keeps the small row at 44 px with 28 px buttons', () => {
    const { getByRole } = renderWithTheme(
      <ChatInput accessibilityLabel={accessibilityLabel} variant="compact" defaultValue="Hi" />,
    );
    // one 20 px line with 12 px above and below
    expect(getByRole('textbox', { name: accessibilityLabel })).toHaveStyle({
      paddingTop: '12px',
      paddingBottom: '12px',
    });
    expect(getByRole('button', { name: 'Attach file' })).toHaveStyle({ height: '28px' });
    expect(getByRole('button', { name: 'Send' })).toHaveStyle({ height: '28px' });
  });

  describe('deprecated size', () => {
    const sizeWarning = '`size` is deprecated';
    const countSizeWarnings = (warn: jest.SpyInstance): number =>
      warn.mock.calls.filter(([message]) => String(message).includes(sizeWarning)).length;

    it('keeps size="small" as the 44 px compact row', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} size="small" defaultValue="Hi" />,
      );
      expect(getByRole('textbox', { name: accessibilityLabel })).toHaveStyle({
        paddingTop: '12px',
        paddingBottom: '12px',
      });
      expect(getByRole('button', { name: 'Send' })).toHaveStyle({ height: '28px' });
      warn.mockRestore();
    });

    it('warns once per mount when size is set, and not without it', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { rerender, unmount } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} size="small" />,
      );
      rerender(
        <BladeProvider themeTokens={bladeTheme} colorScheme="light">
          <ChatInput accessibilityLabel={accessibilityLabel} size="medium" />
        </BladeProvider>,
      );
      expect(countSizeWarnings(warn)).toBe(1);
      unmount();

      warn.mockClear();
      renderWithTheme(<ChatInput accessibilityLabel={accessibilityLabel} variant="compact" />);
      expect(countSizeWarnings(warn)).toBe(0);
      warn.mockRestore();
    });

    it('lets variant win when both are set', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { getByRole } = renderWithTheme(
        <ChatInput
          accessibilityLabel={accessibilityLabel}
          size="small"
          variant="floating"
          defaultValue="Hi"
        />,
      );
      // the floating row: one 20 px line with 18 px above and below
      expect(getByRole('textbox', { name: accessibilityLabel })).toHaveStyle({
        paddingTop: '18px',
      });
      expect(getByRole('button', { name: 'Send' })).toHaveStyle({ height: '32px' });
      warn.mockRestore();
    });
  });

  describe('variant="floating"', () => {
    const getFrame = (container: HTMLElement): HTMLElement =>
      container.querySelector<HTMLElement>('.focus-ring-wrapper')!;
    const getFill = (container: HTMLElement): HTMLElement =>
      container.querySelector<HTMLElement>('.__blade-base-input-wrapper')!;
    // jsdom drops box-shadow from computed styles, so read it from the element's own class rules
    const getBoxShadow = (element: HTMLElement): string | undefined => {
      const css = Array.from(document.querySelectorAll('style'))
        .map((style) => style.textContent ?? '')
        .join('')
        .replace(/\s/g, '');
      let boxShadow: string | undefined;
      Array.from(element.classList).forEach((className) => {
        const match = new RegExp(`\\.${className}\\{[^}]*box-shadow:([^;}]+)`).exec(css);
        if (match) boxShadow = match[1];
      });
      return boxShadow;
    };
    const shadow = (value: string): string => value.replace(/\s/g, '');

    // the frame reaches 2 px out on each side and 1 px above and below; the fill pads its content
    // in by the same amount, so the text and the page around the box stay where they are
    const grownFrame = { marginTop: '-1px', marginLeft: '-2px', width: 'calc(100% + 4px)' };
    const grownFill = { paddingTop: '1px', paddingLeft: '2px' };

    // jsdom applies no media rule but `screen`, so it renders as a browser without reduced
    // motion. To prove the reduced motion rule, read it from the style sheets and match it to
    // the element.
    const reducedMotionMedia = '(prefers-reduced-motion: reduce)';
    type StyleRule = { selectorText: string; style: CSSStyleDeclaration };
    type MediaRule = { media: MediaList; cssRules: CSSRuleList };
    const isMediaRule = (rule: CSSRule): rule is CSSRule & MediaRule => 'media' in rule;
    const isStyleRule = (rule: CSSRule): rule is CSSRule & StyleRule => 'selectorText' in rule;
    const matches = (element: HTMLElement, rule: StyleRule): boolean => {
      try {
        return element.matches(rule.selectorText);
      } catch {
        // pseudo-elements, such as ::placeholder, cannot match an element
        return false;
      }
    };
    const getRules = (element: HTMLElement, media?: string): StyleRule[] =>
      Array.from(document.styleSheets)
        .flatMap((sheet) =>
          Array.from(sheet.cssRules).flatMap((rule) => {
            if (isMediaRule(rule)) {
              // styled-components drops the spaces from the media query
              if (rule.media.mediaText.replace(/\s/g, '') !== media?.replace(/\s/g, '')) return [];
              return Array.from(rule.cssRules).filter(isStyleRule);
            }
            return media === undefined && isStyleRule(rule) ? [rule] : [];
          }),
        )
        .filter((rule) => matches(element, rule));
    // classes, attributes and pseudo-classes; enough to compare these selectors
    const getSpecificity = (selector: string): number =>
      (selector.match(/\.|\[|(?<!:):(?!:)/g) ?? []).length;

    it('is one 56 px row with 32 px buttons', () => {
      const { getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} variant="floating" defaultValue="Hi" />,
      );
      // one 20 px line with 18 px above and below
      expect(getByRole('textbox', { name: accessibilityLabel })).toHaveStyle({
        paddingTop: '18px',
        paddingBottom: '18px',
      });
      expect(getByRole('button', { name: 'Attach file' })).toHaveStyle({ height: '32px' });
      expect(getByRole('button', { name: 'Send' })).toHaveStyle({ height: '32px' });
    });

    it('has the high raised shadow; the default input keeps the low raised one', () => {
      const { container: floating } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} variant="floating" />,
      );
      expect(getBoxShadow(getFrame(floating))).toBe(
        shadow(bladeTheme.elevation.onLight.highRaised),
      );
      const { container: plain } = renderWithTheme(<ChatInput accessibilityLabel="Plain" />);
      expect(getBoxShadow(getFrame(plain))).toBe(shadow(bladeTheme.elevation.onLight.lowRaised));
    });

    it('grows the frame on focus without moving the text', async () => {
      const user = userEvent.setup();
      const { container, getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} variant="floating" />,
      );
      expect(getFrame(container)).not.toHaveStyle(grownFrame);

      await user.click(getByRole('textbox', { name: accessibilityLabel }));
      expect(getFrame(container)).toHaveStyle(grownFrame);
      expect(getFill(container)).toHaveStyle(grownFill);

      await user.click(document.body);
      expect(getFrame(container)).not.toHaveStyle(grownFrame);
    });

    it('does not grow a default input on focus', async () => {
      const user = userEvent.setup();
      const { container, getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} variant="compact" />,
      );
      await user.click(getByRole('textbox', { name: accessibilityLabel }));
      expect(getFrame(container)).not.toHaveStyle(grownFrame);
    });

    it('does not grow with reduced motion', async () => {
      const user = userEvent.setup();
      const { container, getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} variant="floating" />,
      );
      await user.click(getByRole('textbox', { name: accessibilityLabel }));
      const frame = getFrame(container);

      const [frameRule] = getRules(frame, reducedMotionMedia);
      expect(frameRule.style.width).toBe('calc(100% + 0px)');
      expect(frameRule.style.margin).toBe('0px 0px');
      const [fillRule] = getRules(getFill(container), reducedMotionMedia);
      expect(fillRule.style.padding).toBe('0px 0px');

      // it wins over every rule that sizes the focused frame, the grow rule included
      const sizingRules = getRules(frame).filter((rule) => rule.style.width || rule.style.margin);
      expect(sizingRules.some((rule) => rule.style.width === grownFrame.width)).toBe(true);
      sizingRules.forEach((rule) => {
        expect(getSpecificity(frameRule.selectorText)).toBeGreaterThan(
          getSpecificity(rule.selectorText),
        );
      });
    });

    it('grows when motion is allowed', async () => {
      const user = userEvent.setup();
      const { container, getByRole } = renderWithTheme(
        <ChatInput accessibilityLabel={accessibilityLabel} variant="floating" />,
      );
      await user.click(getByRole('textbox', { name: accessibilityLabel }));
      // only the reduced motion media query holds the rule that stops the grow
      expect(getRules(getFrame(container), reducedMotionMedia)).toHaveLength(1);
      expect(getFrame(container)).toHaveStyle(grownFrame);
      expect(getFill(container)).toHaveStyle(grownFill);
    });
  });
});
