## Component Name

CodeBlock

## Description

CodeBlock shows code, JSON or terminal output as plain text in a bordered box. A header carries a title (such as a file name), the language and a copy button, and line numbers run down the left. Long lines scroll sideways rather than wrap. Use `color="negative"` for errors, such as a failed tool call.

## Important Constraints

- `code` is required and is plain text. It is never parsed as HTML, and there is no syntax colouring; `language` is a label only.
- On React Native, Blade has no clipboard library, so the copy button only shows when `onCopy` is set, and the product copies the code in `onCopy`. On web, CodeBlock copies the code itself and then calls `onCopy`; where the browser gives no clipboard (such as a page not served over https), the copy button hides.
- The header shows only when there is something in it: a `title`, a `language` or a copy button.

## TypeScript Types

```typescript
type CodeBlockProps = {
  /**
   * The code to show, as plain text. Line breaks start new lines; spaces are kept.
   */
  code: string;
  /**
   * Name shown in the header, such as a file name ("refund.json") or "Tool error".
   */
  title?: string;
  /**
   * Language shown at the end of the header, such as "json" or "text". A label only.
   */
  language?: string;
  /**
   * small: for tight spaces such as an opened Trace step. medium: roomier padding and a larger title.
   * @default 'medium'
   */
  size?: 'small' | 'medium';
  /**
   * negative turns the block red, for errors.
   * @default 'neutral'
   */
  color?: 'neutral' | 'negative';
  /**
   * @default true
   */
  showLineNumbers?: boolean;
  /**
   * @default true
   */
  showHeader?: boolean;
  /**
   * Called after someone presses copy. Required on React Native for the copy button to show.
   */
  onCopy?: ({ code }: { code: string }) => void;
  testID?: string;
} & StyledPropsBlade &
  DataAnalyticsAttribute;
```

## Usage Guidelines

**Do**

- Use CodeBlock for tool input and output, JSON payloads, logs and error stacks.
- Format JSON before passing it, for example `JSON.stringify(value, null, 2)`.
- Use `size="small"` inside dense surfaces such as an opened `TraceItem`.
- Use `color="negative"` with a title such as "Tool error" for failures.

**Don't**

- Don't use CodeBlock for a short code word inside a sentence; use `Code` instead.
- Don't pass HTML or markdown and expect it to render; it shows as text.

## Examples

### JSON output

```tsx
import React from 'react';
import { CodeBlock } from '@razorpay/blade/components';

const refund = { payment_id: 'pay_Qx81Lm2', amount: 249900, status: 'captured' };

const RefundOutput = () => {
  return <CodeBlock title="refund.json" language="json" code={JSON.stringify(refund, null, 2)} />;
};

export default RefundOutput;
```

### Tool error

```tsx
import React from 'react';
import { CodeBlock } from '@razorpay/blade/components';

const ToolError = () => {
  return (
    <CodeBlock
      size="small"
      color="negative"
      title="Tool error"
      language="text"
      code={'Error: Payment is already refunded\n  at createRefund (refunds.ts:42:11)'}
    />
  );
};

export default ToolError;
```
