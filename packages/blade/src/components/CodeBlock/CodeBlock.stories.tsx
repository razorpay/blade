import type { StoryFn, Meta } from '@storybook/react-vite';
import React from 'react';
import type { CodeBlockProps } from './types';
import { CodeBlock as CodeBlockComponent } from './CodeBlock';
import { Box } from '~components/Box';
import { Heading, Text } from '~components/Typography';
import { Sandbox } from '~utils/storybook/Sandbox';
import StoryPageWrapper from '~utils/storybook/StoryPageWrapper';
import { getStyledPropsArgTypes } from '~components/Box/BaseBox/storybookArgTypes';

const refundJson = `{
  "payment_id": "pay_Qx81Lm2",
  "amount": 249900,
  "status": "captured"
}`;

const toolError = `Error: Payment is already refunded
  at createRefund (refunds.ts:42:11)
  at runTool (agent.ts:118:5)`;

const Page = (): React.ReactElement => {
  return (
    <StoryPageWrapper
      componentName="CodeBlock"
      componentDescription="CodeBlock shows code, JSON or terminal output as plain text, with a header (title, language and a copy button) and line numbers. Use the negative colour for errors."
      apiDecisionLink={null}
      figmaURL="https://www.figma.com/design/jubmQL9Z8V7881ayUD95ps/Blade-DSL?node-id=127799-158"
    >
      <Heading size="large">Usage</Heading>
      <Sandbox>
        {`
          import { CodeBlock } from "@razorpay/blade/components";

          const refund = { payment_id: "pay_Qx81Lm2", amount: 249900, status: "captured" };

          function App() {
            return (
              <CodeBlock
                title="refund.json"
                language="json"
                code={JSON.stringify(refund, null, 2)}
              />
            );
          }

          export default App;
        `}
      </Sandbox>
    </StoryPageWrapper>
  );
};

export default {
  title: 'Components/CodeBlock',
  component: CodeBlockComponent,
  tags: ['autodocs'],
  args: {
    code: refundJson,
    title: 'refund.json',
    language: 'json',
    size: 'medium',
    color: 'neutral',
    showLineNumbers: true,
    showHeader: true,
  },
  argTypes: getStyledPropsArgTypes(),
  parameters: {
    docs: {
      page: Page,
    },
  },
} as Meta<CodeBlockProps>;

const CodeBlockTemplate: StoryFn<typeof CodeBlockComponent> = (args) => (
  <Box maxWidth="440px">
    <CodeBlockComponent {...args} />
  </Box>
);

export const CodeBlock = CodeBlockTemplate.bind({});
CodeBlock.storyName = 'CodeBlock';

export const SizesAndColors: StoryFn<typeof CodeBlockComponent> = () => (
  <Box display="flex" flexDirection="column" gap="spacing.8">
    {(['small', 'medium'] as const).map((size) => (
      <Box key={size} display="flex" flexDirection="column" gap="spacing.3">
        <Text size="small" color="surface.text.gray.muted">
          size=&quot;{size}&quot;
        </Text>
        <Box display="flex" flexWrap="wrap" gap="spacing.6" alignItems="flex-start">
          <Box width={size === 'small' ? '360px' : '440px'}>
            <CodeBlockComponent size={size} title="refund.json" language="json" code={refundJson} />
          </Box>
          <Box width={size === 'small' ? '360px' : '440px'}>
            <CodeBlockComponent
              size={size}
              color="negative"
              title="Tool error"
              language="text"
              code={toolError}
            />
          </Box>
        </Box>
      </Box>
    ))}
  </Box>
);
SizesAndColors.storyName = 'Sizes and colours';

export const WithoutHeaderOrLineNumbers: StoryFn<typeof CodeBlockComponent> = () => (
  <Box maxWidth="440px" display="flex" flexDirection="column" gap="spacing.5">
    <CodeBlockComponent code={refundJson} showHeader={false} />
    <CodeBlockComponent
      title="refund.json"
      language="json"
      code={refundJson}
      showLineNumbers={false}
    />
  </Box>
);
WithoutHeaderOrLineNumbers.storyName = 'Without header or line numbers';

export const LongLines: StoryFn<typeof CodeBlockComponent> = () => (
  <Box maxWidth="360px">
    <CodeBlockComponent
      size="small"
      title="request.log"
      language="text"
      code={`POST /v1/payments/pay_Qx81Lm2/refund 200 OK in 412ms {"amount":249900,"speed":"normal","notes":{"reason":"customer request"}}\nPOST /v1/payments/pay_Qx81Lm2/refund 409 Conflict in 38ms`}
    />
  </Box>
);
LongLines.storyName = 'Long lines scroll sideways';

export const TabIndentedCode: StoryFn<typeof CodeBlockComponent> = () => (
  <Box maxWidth="440px">
    <CodeBlockComponent
      title="refund.go"
      language="go"
      code={`func refund(p Payment) error {\n\tif p.Status != "captured" {\n\t\treturn ErrNotCaptured\n\t}\n\treturn nil\n}`}
    />
  </Box>
);
TabIndentedCode.storyName = 'Tab-indented code';
