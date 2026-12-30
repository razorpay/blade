/* eslint-disable import/extensions */
import userEvent from '@testing-library/user-event';
import { waitFor } from '@testing-library/react';
import { CodeBlock } from '../CodeBlock';
import renderWithTheme from '~utils/testing/renderWithTheme.web';
import assertAccessible from '~utils/testing/assertAccessible.web';

const code = `{
  "payment_id": "pay_Qx81Lm2",
  "status": "captured"
}`;

const stubClipboard = (clipboard?: { writeText: jest.Mock }): void => {
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
};

describe('<CodeBlock />', () => {
  // jsdom has no clipboard, and the copy button hides without one
  beforeEach(() => stubClipboard({ writeText: jest.fn().mockResolvedValue(undefined) }));
  afterEach(() => stubClipboard(undefined));

  it('should render the header, line numbers and code', () => {
    const { container, getByText } = renderWithTheme(
      <CodeBlock title="refund.json" language="json" code={code} />,
    );
    expect(getByText('refund.json')).toBeInTheDocument();
    expect(getByText('json')).toBeInTheDocument();
    expect(getByText(/"payment_id": "pay_Qx81Lm2"/)).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });

  it('should render the negative small block', () => {
    const { container } = renderWithTheme(
      <CodeBlock size="small" color="negative" title="Tool error" code="Error: Refunded" />,
    );
    expect(container).toMatchSnapshot();
  });

  it('should number each line, ignoring a final line break', () => {
    const { container } = renderWithTheme(<CodeBlock code={'a\nb\nc\n'} showHeader={false} />);
    const [numbers] = container.querySelectorAll('[data-blade-component="base-text"]');
    expect(numbers.textContent).toBe('1\n2\n3');
    // decorative, so screen readers read the code alone
    expect(numbers.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('should hide the header and line numbers when asked', () => {
    const { queryByRole, container } = renderWithTheme(
      <CodeBlock code="a" title="refund.json" showHeader={false} showLineNumbers={false} />,
    );
    expect(queryByRole('button')).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent('refund.json');
    expect(container.querySelectorAll('[data-blade-component="base-text"]')).toHaveLength(1);
  });

  it('should copy the code and call onCopy', async () => {
    const user = userEvent.setup();
    const writeText = jest.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    const onCopy = jest.fn();
    const { getByRole } = renderWithTheme(<CodeBlock code={code} onCopy={onCopy} />);

    await user.click(getByRole('button', { name: 'Copy code' }));
    expect(writeText).toHaveBeenCalledWith(code);
    await waitFor(() => expect(onCopy).toHaveBeenCalledWith({ code }));
    expect(getByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('should not show copied or call onCopy when the browser refuses to copy', async () => {
    const user = userEvent.setup();
    const writeText = jest.fn().mockRejectedValue(new Error('Write permission denied'));
    stubClipboard({ writeText });
    const onCopy = jest.fn();
    const { getByRole } = renderWithTheme(<CodeBlock code={code} onCopy={onCopy} />);

    await user.click(getByRole('button', { name: 'Copy code' }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(onCopy).not.toHaveBeenCalled();
    expect(getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
  });

  it('should hide the copy button when the browser gives no clipboard', () => {
    stubClipboard(undefined);
    const { queryByRole, getByText } = renderWithTheme(
      <CodeBlock title="refund.json" code={code} onCopy={jest.fn()} />,
    );
    expect(getByText('refund.json')).toBeInTheDocument();
    expect(queryByRole('button')).not.toBeInTheDocument();
  });

  it('should show tabs 2 spaces wide and copy them as tabs', async () => {
    const user = userEvent.setup();
    const writeText = jest.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    const tabbed = 'if (ok) {\n\treturn;\n}';
    const { container, getByRole } = renderWithTheme(
      <CodeBlock code={tabbed} showLineNumbers={false} onCopy={jest.fn()} />,
    );
    const code = container.querySelector('[data-blade-component="base-text"]') as HTMLElement;
    expect(code.textContent).toBe(tabbed);
    expect(code).toHaveStyle({ tabSize: '2' });

    await user.click(getByRole('button', { name: 'Copy code' }));
    expect(writeText).toHaveBeenCalledWith(tabbed);
  });

  it('should pass accessibility checks', async () => {
    const { container } = renderWithTheme(
      <CodeBlock title="refund.json" language="json" code={code} />,
    );
    await assertAccessible(container);
  });

  it('should set testID and analytics attributes', () => {
    const { getByTestId } = renderWithTheme(
      <CodeBlock code="a" testID="code-block" data-analytics-name="tool-output" />,
    );
    expect(getByTestId('code-block')).toHaveAttribute('data-analytics-name', 'tool-output');
  });
});
