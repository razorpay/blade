/* eslint-disable import/extensions */
import { fireEvent } from '@testing-library/react-native';
import { CodeBlock } from '../CodeBlock';
import renderWithTheme from '~utils/testing/renderWithTheme.native';

beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
afterAll(() => jest.restoreAllMocks());

const code = '{\n  "amount": 249900\n}';

describe('<CodeBlock />', () => {
  it('should render with a header and line numbers', () => {
    const { toJSON } = renderWithTheme(
      <CodeBlock title="refund.json" language="json" code={code} onCopy={jest.fn()} />,
    );
    expect(toJSON()).toMatchSnapshot();
  });

  it('should only show copy when onCopy is set', () => {
    const { queryByRole } = renderWithTheme(<CodeBlock title="refund.json" code={code} />);
    expect(queryByRole('button')).toBeNull();
  });

  it('should show tabs as 2 spaces but copy the original code', () => {
    const onCopy = jest.fn();
    const tabbed = 'if (ok) {\n\treturn;\n}';
    const { getByText, getByRole } = renderWithTheme(
      <CodeBlock code={tabbed} showLineNumbers={false} onCopy={onCopy} />,
    );
    expect(getByText('if (ok) {\n  return;\n}')).toBeTruthy();
    fireEvent.press(getByRole('button'));
    expect(onCopy).toHaveBeenCalledWith({ code: tabbed });
  });

  it('should call onCopy when copy is pressed', () => {
    const onCopy = jest.fn();
    const { getByRole } = renderWithTheme(<CodeBlock code={code} onCopy={onCopy} />);
    fireEvent.press(getByRole('button'));
    expect(onCopy).toHaveBeenCalledWith({ code });
  });
});
