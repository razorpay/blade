import React, { useState, useRef } from 'react';
import type { StoryFn, Meta } from '@storybook/react-vite';
import { jsonrepair } from 'jsonrepair';
import { GenUIProvider } from './GenUIProvider';
import { GenUISchemaRenderer } from './GenUISchemaRenderer';
import type { GenUIComponent, TableComponent } from './GenUIComponents';
import type { GenUIActionSlotRenderer, GenUIComponentActionsRegistry } from './types';
import { cardLayoutSamples } from './__tests__/cardLayoutSamples';
import { Box } from '~components/Box';
import type { BoxProps } from '~components/Box';
import { getBoxArgTypes } from '~components/Box/BaseBox/storybookArgTypes';
import { Text } from '~components/Typography';
import { Link } from '~components/Link';
import { DownloadIcon, CopyIcon } from '~components/Icons';

export default {
  title: 'Patterns/GenUI',
  component: GenUISchemaRenderer,
  args: {},
  tags: ['autodocs'],
  argTypes: getBoxArgTypes(),
} as Meta<BoxProps>;

const schema = {
  components: [
    {
      component: 'TEXT',
      content: '# Example of All UI Components',
    },
    {
      component: 'TEXT',
      content:
        'This template demonstrates various UI components including charts, tables, alerts, and cards. Each component is tailored to specific data types and user intents.',
    },
    {
      component: 'TEXT',
      content:
        '### Features\n\n- **Bold text** and *italic text* support\n- `Inline code` and code blocks\n- [Links](https://razorpay.com) to external resources\n- Ordered and unordered lists',
    },
    {
      component: 'TEXT',
      content:
        '### Numbered List\n\n1. First item\n2. Second item\n3. Third item with **bold** and *italic*\n4. Fourth item with `code`',
    },
    {
      component: 'TEXT',
      content: '### Amount Component\n',
    },
    { component: 'AMOUNT', value: 10000, currency: 'INR' },
    {
      component: 'STACK',
      direction: 'vertical',
      gap: 'medium',
      children: [
        {
          component: 'STACK',
          direction: 'horizontal',
          gap: 'medium',
          children: [
            {
              component: 'CARD',
              title: 'Line Chart Example',
              description: 'Visualizing trends over time.',
              children: [
                {
                  component: 'CHART',
                  chartType: 'line',
                  variant: 'full',
                  valueFormatter: {
                    type: 'number',
                  },
                  xAxis: 'month',
                  data: [
                    {
                      month: 'January',
                      value: 100,
                    },
                    {
                      month: 'February',
                      value: 150,
                    },
                    {
                      month: 'March',
                      value: 200,
                    },
                  ],
                },
              ],
            },
            {
              component: 'CARD',
              title: 'Bar Chart Example',
              description: 'Comparing categories.',
              children: [
                {
                  component: 'CHART',
                  chartType: 'bar',
                  variant: 'full',
                  valueFormatter: {
                    type: 'number',
                  },
                  xAxis: 'category',
                  data: [
                    {
                      category: 'A',
                      value: 300,
                    },
                    {
                      category: 'B',
                      value: 450,
                    },
                    {
                      category: 'C',
                      value: 120,
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          component: 'CARD',
          title: 'Pie Chart Example',
          description: 'Part-to-whole relationships.',
          children: [
            {
              component: 'CHART',
              chartType: 'pie',
              variant: 'full',
              valueFormatter: {
                type: 'percent',
              },
              xAxis: 'segment',
              data: [
                {
                  segment: 'Segment 1',
                  value: 40,
                },
                {
                  segment: 'Segment 2',
                  value: 35,
                },
                {
                  segment: 'Segment 3',
                  value: 25,
                },
              ],
            },
          ],
        },
        {
          component: 'CARD',
          children: [
            {
              component: 'TEXT',
              content:
                'This card demonstrates optional title/subtitle. It only contains body content without a CardHeader.',
            },
            {
              component: 'BADGE',
              text: 'No Header',
              color: 'notice',
            },
          ],
        },
        {
          component: 'TABLE',
          headers: ['Transaction ID', 'Customer', 'Status', 'Amount', 'Date', 'Details'],
          rowActions: [
            {
              type: 'ICON_BUTTON',
              icon: 'view',
              accessibilityLabel: 'View transaction',
              action: {
                type: 'TABLE_ROW_ACTION',
                eventName: 'view_transaction',
              },
            },
            {
              type: 'ICON_BUTTON',
              icon: 'edit',
              accessibilityLabel: 'Edit transaction',
              action: {
                type: 'TABLE_ROW_ACTION',
                eventName: 'edit_transaction',
              },
            },
            {
              type: 'ICON_BUTTON',
              icon: 'delete',
              accessibilityLabel: 'Delete transaction',
              action: {
                type: 'TABLE_ROW_ACTION',
                eventName: 'delete_transaction',
              },
            },
          ],
          rows: [
            [
              {
                component: 'TEXT',
                value: 'pay_NxGT5fK8mZ2abc',
                copyable: true,
              },
              {
                component: 'TEXT',
                value: 'Alice Johnson',
              },
              {
                component: 'BADGE',
                value: 'Captured',
                color: 'positive',
              },
              {
                component: 'AMOUNT',
                value: 500000,
                currency: 'INR',
              },
              {
                component: 'DATE',
                value: '2024-01-15T14:30:00Z',
                dateFormat: 'DD MMM YYYY, HH:mm',
              },
              {
                component: 'LINK',
                text: 'View Details',
                action: {
                  type: 'CLICK',
                  eventName: 'link_click',
                  data: {
                    url: 'https://dashboard.razorpay.com/payments/pay_NxGT5fK8mZ2abc',
                  },
                },
              },
            ],
            [
              {
                component: 'TEXT',
                value: 'pay_MwFS4eJ7lY1xyz',
                copyable: true,
              },
              {
                component: 'TEXT',
                value: 'Bob Smith',
              },
              {
                component: 'INDICATOR',
                value: 'Processing',
                color: 'notice',
              },
              {
                component: 'AMOUNT',
                value: 7500,
                currency: 'USD',
              },
              {
                component: 'DATE',
                value: '2024-01-14T09:15:00Z',
                dateFormat: 'DD MMM YYYY, HH:mm',
              },
              {
                component: 'LINK',
                text: 'View Details',
                action: {
                  type: 'CLICK',
                  eventName: 'link_click',
                  data: {
                    url: 'https://dashboard.razorpay.com/payments/pay_MwFS4eJ7lY1xyz',
                  },
                },
              },
            ],
            [
              {
                component: 'TEXT',
                value: 'pay_LvER3dI6kX0def',
                copyable: true,
              },
              {
                component: 'TEXT',
                value: 'Charlie Brown',
              },
              {
                component: 'BADGE',
                value: 'Failed',
                color: 'negative',
              },
              {
                component: 'AMOUNT',
                value: 25000,
                currency: 'MYR',
              },
              {
                component: 'DATE',
                value: '2024-01-13T16:45:00Z',
                dateFormat: 'DD MMM YYYY, HH:mm',
              },
              {
                component: 'LINK',
                text: 'View Details',
                action: {
                  type: 'CLICK',
                  eventName: 'link_click',
                  data: {
                    url: 'https://dashboard.razorpay.com/payments/pay_LvER3dI6kX0def',
                  },
                },
              },
            ],
            [
              {
                component: 'TEXT',
                value: 'pay_KuDQ2cH5jW9ghi',
                copyable: true,
              },
              {
                component: 'TEXT',
                value: 'Diana Ross',
              },
              {
                component: 'INDICATOR',
                value: 'Refunded',
                color: 'information',
              },
              {
                component: 'AMOUNT',
                value: 150000,
                currency: 'INR',
              },
              {
                component: 'DATE',
                value: '2024-01-12T11:20:00Z',
                dateFormat: 'DD MMM YYYY, HH:mm',
              },
              {
                component: 'LINK',
                text: 'View Details',
                action: {
                  type: 'CLICK',
                  eventName: 'link_click',
                  data: {
                    url: 'https://dashboard.razorpay.com/payments/pay_KuDQ2cH5jW9ghi',
                  },
                },
              },
            ],
          ],
        },
        {
          component: 'ALERT',
          title: 'Important Notice',
          description: 'Ensure all data is reviewed before submission.',
          color: 'notice',
          actions: {
            primary: {
              text: 'Review Data',
              action: {
                type: 'CLICK',
                eventName: 'review_data',
                data: {
                  message: 'Review the data',
                },
              },
            },
            secondary: {
              text: 'Dismiss',
              action: {
                type: 'CLICK',
                eventName: 'dismiss_alert',
                data: {
                  message: 'Dismiss the alert',
                },
              },
            },
          },
        },
        {
          component: 'CARD',
          title: 'Payment Link Created',
          description: 'Your new payment link is ready',
          footer: null,
          children: [
            {
              component: 'STACK',
              direction: 'vertical',
              gap: 'medium',
              children: [
                {
                  component: 'INFO_GROUP',
                  items: [
                    {
                      key: { children: 'Amount' },
                      value: { children: { component: 'AMOUNT', value: 100, currency: 'INR' } },
                    },
                    {
                      key: { children: 'Status' },
                      value: {
                        children: { component: 'BADGE', text: 'Created', color: 'positive' },
                      },
                    },
                    { key: { children: 'Link ID' }, value: { children: 'plink_SP2rJtPRhJ5gZu' } },
                  ],
                },
                {
                  component: 'LINK',
                  text: 'Open Payment Link',
                  action: {
                    type: 'CLICK',
                    eventName: 'link_click',
                    data: { url: 'https://rzp.io/rzp/8nMpkJZ' },
                  },
                },
              ],
            },
          ],
        },
        {
          component: 'STACK',
          direction: 'horizontal',
          gap: 'medium',
          children: [
            {
              component: 'CARD',
              title: 'Summary Card 1',
              children: [
                {
                  component: 'TEXT',
                  content: 'Key metric: 75%',
                },
              ],
            },
            {
              component: 'CARD',
              title: 'Summary Card 2',
              children: [
                {
                  component: 'TEXT',
                  content: 'Revenue: $50,000',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const SimpleGenUITemplate: StoryFn<typeof GenUISchemaRenderer> = (): JSX.Element => {
  const fullJSONString = JSON.stringify(schema, null, 2);
  const totalJSONLength = fullJSONString.length;
  const [jsonPosition, setJsonPosition] = useState(7200);
  const lastValidComponentsRef = useRef(schema.components);

  // Try to parse the partial JSON and update last valid components if successful
  const partialJSONString = fullJSONString.slice(0, jsonPosition);
  let componentsToRender = lastValidComponentsRef.current;

  try {
    // Try to repair and parse the incomplete JSON using jsonrepair
    const repairedJSON = jsonrepair(partialJSONString);
    const partialSchema = JSON.parse(repairedJSON);
    // If parsing succeeds and we have components, update the ref and use them
    if (partialSchema.components && Array.isArray(partialSchema.components)) {
      lastValidComponentsRef.current = partialSchema.components;
      componentsToRender = partialSchema.components;
    }
  } catch {
    // If parsing fails, use the last valid components from ref
  }

  return (
    <Box>
      <GenUIProvider>
        {componentsToRender && componentsToRender.length > 0 ? (
          <GenUISchemaRenderer
            isAnimating={false}
            animateOptions={{ duration: 300, sep: 'word' }}
            components={componentsToRender}
          />
        ) : (
          <Box padding="spacing.5">
            <Text color="surface.text.gray.muted">
              Move the slider to start rendering components from the JSON schema...
            </Text>
          </Box>
        )}
      </GenUIProvider>
      <Box
        position="fixed"
        bottom="spacing.5"
        left="spacing.0"
        right="spacing.0"
        display="flex"
        justifyContent="center"
        zIndex={1000}
      >
        <Box
          width="400px"
          padding="spacing.5"
          backgroundColor="surface.background.gray.intense"
          borderWidth="thin"
          borderColor="surface.border.gray.muted"
          borderRadius="medium"
          elevation="highRaised"
        >
          <Text size="medium" weight="semibold" marginBottom="spacing.2">
            JSON Progress: {jsonPosition.toLocaleString()} / {totalJSONLength.toLocaleString()}{' '}
            characters ({Math.round((jsonPosition / totalJSONLength) * 100)}%)
          </Text>
          <input
            type="range"
            min={0}
            max={totalJSONLength}
            value={jsonPosition}
            onChange={(e) => setJsonPosition(Number(e.target.value))}
            style={{
              width: '100%',
              cursor: 'pointer',
            }}
          />
        </Box>
      </Box>
    </Box>
  );
};

export const SimpleGenUI = SimpleGenUITemplate.bind({});

type TextStringStoryArgs = {
  content: string;
};

const TextStringTemplate: StoryFn<TextStringStoryArgs> = ({ content }): JSX.Element => {
  return (
    <GenUIProvider>
      <GenUISchemaRenderer
        isAnimating={false}
        components={[
          {
            component: 'TEXT',
            content,
          },
        ]}
      />
    </GenUIProvider>
  );
};

export const TextString = TextStringTemplate.bind({});
TextString.args = {
  content: [
    '# Heading 1',
    '## Heading 2',
    '### Heading 3',
    '#### Heading 4',
    '##### Heading 5',
    '###### Heading 6',
    '',
    'This is a regular paragraph with **bold text**, *italic text*, ***bold and italic***, and `inline code`.',
    '',
    'Here is a [hyperlink](https://razorpay.com) inside a sentence.',
    '',
    '### Unordered List',
    '',
    '- First item',
    '- Second item with **bold**',
    '- Third item with *italic*',
    '  - Nested item A',
    '  - Nested item B',
    '- Fourth item',
    '',
    '### Ordered List',
    '',
    '1. Step one',
    '2. Step two with `code`',
    '3. Step three',
    '   1. Sub-step A',
    '   2. Sub-step B',
    '4. Step four',
    '',
    '### Blockquote',
    '',
    '> This is a blockquote with **bold** and *italic* inside it.',
    '> It can span multiple lines.',
    '',
    '### Code Block',
    '',
    '```js',
    'const greeting = "Hello, Blade!";',
    'console.log(greeting);',
    '```',
    '',
    '### Mixed Emphasis',
    '',
    'You can combine *italic and **bold inside italic*** or **bold with *italic inside bold***.',
    '',
    '---',
    '',
    '*Footer note in italics.*',
  ].join('\n'),
};
TextString.argTypes = {
  content: {
    control: 'text',
  },
};

const defaultTableRowActions = [
  {
    type: 'ICON_BUTTON',
    icon: 'view',
    accessibilityLabel: 'View details',
    action: {
      type: 'TABLE_ROW_ACTION',
      eventName: 'view_row',
    },
  },
  {
    type: 'ICON_BUTTON',
    icon: 'edit',
    accessibilityLabel: 'Edit row',
    action: {
      type: 'TABLE_ROW_ACTION',
      eventName: 'edit_row',
    },
  },
  {
    type: 'ICON_BUTTON',
    icon: 'delete',
    accessibilityLabel: 'Delete row',
    action: {
      type: 'TABLE_ROW_ACTION',
      eventName: 'delete_row',
    },
  },
];

const wideTableSchema = {
  components: [
    {
      component: 'TEXT',
      content: '# Wide Table Example',
    },
    {
      component: 'TEXT',
      content:
        'This example demonstrates a table with many columns. The table is horizontally scrollable when it overflows.',
    },
    {
      component: 'TABLE',
      headers: [
        'Transaction ID',
        'Customer Name',
        'Email',
        'Phone',
        'Status',
        'Amount',
        'Currency',
        'Payment Method',
        'Date',
        'Region',
        'Notes',
      ],
      rowActions: defaultTableRowActions,
      rows: [
        [
          { component: 'TEXT', value: 'pay_NxGT5fK8mZ2abc', copyable: true },
          { component: 'TEXT', value: 'Alice Johnson' },
          { component: 'TEXT', value: 'alice.johnson@example.com', copyable: true },
          { component: 'TEXT', value: '+91 98765 43210' },
          { component: 'BADGE', value: 'Captured', color: 'positive' },
          { component: 'AMOUNT', value: 500000, currency: 'INR' },
          { component: 'TEXT', value: 'INR' },
          { component: 'TEXT', value: 'Credit Card' },
          { component: 'DATE', value: '2024-01-15T14:30:00Z', dateFormat: 'DD MMM YYYY, HH:mm' },
          { component: 'TEXT', value: 'Asia Pacific' },
          { component: 'TEXT', value: 'Premium customer' },
        ],
        [
          { component: 'TEXT', value: 'pay_MwFS4eJ7lY1xyz', copyable: true },
          { component: 'TEXT', value: 'Bob Smith' },
          { component: 'TEXT', value: 'bob.smith@company.org', copyable: true },
          { component: 'TEXT', value: '+1 555 123 4567' },
          { component: 'BADGE', value: 'Processing', color: 'notice' },
          { component: 'AMOUNT', value: 7500, currency: 'USD' },
          { component: 'TEXT', value: 'USD' },
          { component: 'TEXT', value: 'Debit Card' },
          { component: 'DATE', value: '2024-01-14T09:15:00Z', dateFormat: 'DD MMM YYYY, HH:mm' },
          { component: 'TEXT', value: 'North America' },
          { component: 'TEXT', value: 'First-time buyer' },
        ],
        [
          { component: 'TEXT', value: 'pay_LvER3dI6kX0def', copyable: true },
          { component: 'TEXT', value: 'Charlie Brown' },
          { component: 'TEXT', value: 'charlie.b@email.net', copyable: true },
          { component: 'TEXT', value: '+60 12 345 6789' },
          { component: 'BADGE', value: 'Failed', color: 'negative' },
          { component: 'AMOUNT', value: 25000, currency: 'MYR' },
          { component: 'TEXT', value: 'MYR' },
          { component: 'TEXT', value: 'Bank Transfer' },
          { component: 'DATE', value: '2024-01-13T16:45:00Z', dateFormat: 'DD MMM YYYY, HH:mm' },
          { component: 'TEXT', value: 'Southeast Asia' },
          { component: 'TEXT', value: 'Insufficient funds' },
        ],
        [
          { component: 'TEXT', value: 'pay_KuDQ2cH5jW9ghi', copyable: true },
          { component: 'TEXT', value: 'Diana Ross' },
          { component: 'TEXT', value: 'diana.ross@music.com', copyable: true },
          { component: 'TEXT', value: '+44 20 7946 0958' },
          { component: 'BADGE', value: 'Refunded', color: 'information' },
          { component: 'AMOUNT', value: 150000, currency: 'INR' },
          { component: 'TEXT', value: 'INR' },
          { component: 'TEXT', value: 'UPI' },
          { component: 'DATE', value: '2024-01-12T11:20:00Z', dateFormat: 'DD MMM YYYY, HH:mm' },
          { component: 'TEXT', value: 'Europe' },
          { component: 'TEXT', value: 'Customer requested refund' },
        ],
      ],
    },
  ],
};

const simpleTableSchema = {
  components: [
    {
      component: 'TEXT',
      content: '## Simple Table',
    },
    {
      component: 'TEXT',
      content: 'A basic table with minimal columns that fits within the viewport.',
    },
    {
      component: 'TABLE',
      headers: ['Name', 'Role', 'Status'],
      rowActions: defaultTableRowActions,
      rows: [
        [
          { component: 'TEXT', value: 'John Doe' },
          { component: 'TEXT', value: 'Engineer' },
          { component: 'BADGE', value: 'Active', color: 'positive' },
        ],
        [
          { component: 'TEXT', value: 'Jane Smith' },
          { component: 'TEXT', value: 'Designer' },
          { component: 'BADGE', value: 'Active', color: 'positive' },
        ],
        [
          { component: 'TEXT', value: 'Bob Wilson' },
          { component: 'TEXT', value: 'Manager' },
          { component: 'BADGE', value: 'Away', color: 'notice' },
        ],
      ],
    },
  ],
};

const invoiceTableSchema = {
  components: [
    {
      component: 'TEXT',
      content: '## Invoice Items Table',
    },
    {
      component: 'TEXT',
      content: 'A table showing invoice line items with amounts and quantities.',
    },
    {
      component: 'TABLE',
      headers: ['Item', 'Description', 'Qty', 'Unit Price', 'Total'],
      rowActions: defaultTableRowActions,
      rows: [
        [
          { component: 'TEXT', value: 'SKU-001' },
          { component: 'TEXT', value: 'Premium Widget Pro' },
          { component: 'TEXT', value: '5' },
          { component: 'AMOUNT', value: 2500, currency: 'INR' },
          { component: 'AMOUNT', value: 12500, currency: 'INR' },
        ],
        [
          { component: 'TEXT', value: 'SKU-002' },
          { component: 'TEXT', value: 'Standard Gadget' },
          { component: 'TEXT', value: '10' },
          { component: 'AMOUNT', value: 1000, currency: 'INR' },
          { component: 'AMOUNT', value: 10000, currency: 'INR' },
        ],
        [
          { component: 'TEXT', value: 'SKU-003' },
          { component: 'TEXT', value: 'Service Fee' },
          { component: 'TEXT', value: '1' },
          { component: 'AMOUNT', value: 500, currency: 'INR' },
          { component: 'AMOUNT', value: 500, currency: 'INR' },
        ],
      ],
    },
  ],
};

const settlementTableSchema = {
  components: [
    {
      component: 'TEXT',
      content: '## Settlement Report',
    },
    {
      component: 'TEXT',
      content: 'Settlement details with UTR numbers and bank information.',
    },
    {
      component: 'TABLE',
      headers: [
        'Settlement ID',
        'UTR',
        'Bank Account',
        'Amount',
        'Fee',
        'Net Amount',
        'Date',
        'Status',
      ],
      rowActions: defaultTableRowActions,
      rows: [
        [
          { component: 'TEXT', value: 'setl_ABC123XYZ', copyable: true },
          { component: 'TEXT', value: 'UTIB0002345678901234', copyable: true },
          { component: 'TEXT', value: 'HDFC ****4521' },
          { component: 'AMOUNT', value: 100000, currency: 'INR' },
          { component: 'AMOUNT', value: 236, currency: 'INR' },
          { component: 'AMOUNT', value: 99764, currency: 'INR' },
          { component: 'DATE', value: '2024-01-15T10:00:00Z', dateFormat: 'DD MMM YYYY' },
          { component: 'BADGE', value: 'Processed', color: 'positive' },
        ],
        [
          { component: 'TEXT', value: 'setl_DEF456UVW', copyable: true },
          { component: 'TEXT', value: 'UTIB0009876543210987', copyable: true },
          { component: 'TEXT', value: 'HDFC ****4521' },
          { component: 'AMOUNT', value: 250000, currency: 'INR' },
          { component: 'AMOUNT', value: 590, currency: 'INR' },
          { component: 'AMOUNT', value: 249410, currency: 'INR' },
          { component: 'DATE', value: '2024-01-14T10:00:00Z', dateFormat: 'DD MMM YYYY' },
          { component: 'BADGE', value: 'Processed', color: 'positive' },
        ],
        [
          { component: 'TEXT', value: 'setl_GHI789RST', copyable: true },
          { component: 'TEXT', value: 'UTIB0001122334455667', copyable: true },
          { component: 'TEXT', value: 'ICICI ****8832' },
          { component: 'AMOUNT', value: 75000, currency: 'INR' },
          { component: 'AMOUNT', value: 177, currency: 'INR' },
          { component: 'AMOUNT', value: 74823, currency: 'INR' },
          { component: 'DATE', value: '2024-01-13T10:00:00Z', dateFormat: 'DD MMM YYYY' },
          { component: 'BADGE', value: 'Pending', color: 'notice' },
        ],
      ],
    },
  ],
};

const tableExamplesSchema = {
  components: [
    {
      component: 'TEXT',
      content: '# Table Examples',
    },
    {
      component: 'TEXT',
      content:
        'This page showcases various table configurations - from simple tables that fit within the viewport to wide tables that require horizontal scrolling.',
    },
    ...simpleTableSchema.components,
    { component: 'SPACER', size: 'large' },
    ...invoiceTableSchema.components,
    { component: 'SPACER', size: 'large' },
    ...settlementTableSchema.components,
    { component: 'SPACER', size: 'large' },
    ...wideTableSchema.components,
  ],
};

const TableExamplesTemplate: StoryFn<typeof GenUISchemaRenderer> = (): JSX.Element => {
  const fullJSONString = JSON.stringify(tableExamplesSchema, null, 2);
  const totalJSONLength = fullJSONString.length;
  const [jsonPosition, setJsonPosition] = useState(totalJSONLength);
  const lastValidComponentsRef = useRef(tableExamplesSchema.components);

  const partialJSONString = fullJSONString.slice(0, jsonPosition);
  let componentsToRender = lastValidComponentsRef.current;

  try {
    const repairedJSON = jsonrepair(partialJSONString);
    const partialSchema = JSON.parse(repairedJSON);
    if (partialSchema.components && Array.isArray(partialSchema.components)) {
      lastValidComponentsRef.current = partialSchema.components;
      componentsToRender = partialSchema.components;
    }
  } catch {
    // If parsing fails, use the last valid components from ref
  }

  return (
    <Box>
      <Box maxWidth="900px">
        <GenUIProvider>
          {componentsToRender && componentsToRender.length > 0 ? (
            <GenUISchemaRenderer
              isAnimating={false}
              animateOptions={{ duration: 300, sep: 'word' }}
              components={componentsToRender}
            />
          ) : (
            <Box padding="spacing.5">
              <Text color="surface.text.gray.muted">
                Move the slider to start rendering components from the JSON schema...
              </Text>
            </Box>
          )}
        </GenUIProvider>
      </Box>
      <Box
        position="fixed"
        bottom="spacing.5"
        left="spacing.0"
        right="spacing.0"
        display="flex"
        justifyContent="center"
        zIndex={1000}
      >
        <Box
          width="400px"
          padding="spacing.5"
          backgroundColor="surface.background.gray.intense"
          borderWidth="thin"
          borderColor="surface.border.gray.muted"
          borderRadius="medium"
          elevation="highRaised"
        >
          <Text size="medium" weight="semibold" marginBottom="spacing.2">
            JSON Progress: {jsonPosition.toLocaleString()} / {totalJSONLength.toLocaleString()}{' '}
            characters ({Math.round((jsonPosition / totalJSONLength) * 100)}%)
          </Text>
          <input
            type="range"
            min={0}
            max={totalJSONLength}
            value={jsonPosition}
            onChange={(e) => setJsonPosition(Number(e.target.value))}
            style={{
              width: '100%',
              cursor: 'pointer',
            }}
          />
        </Box>
      </Box>
    </Box>
  );
};

export const TableExamples = TableExamplesTemplate.bind({});

/**
 * Consumer-registered action slots.
 *
 * The consumer registers action UI per component type via `config.componentActions`.
 * GenUI renders each registered render prop in a slot *below* the component (outside
 * the gradient ring) and hands it the component's `data` (schema/props) and a
 * `componentRef` to its DOM node — so the consumer fully owns the action UI + logic
 * (CSV export, PNG capture, copy, ...) without GenUI prescribing the buttons.
 */
const componentActionsSchema = {
  components: [
    {
      component: 'CARD',
      title: 'Payment Link Created',
      description: 'Your new payment link is ready',
      children: [
        {
          component: 'INFO_GROUP',
          items: [
            {
              key: { children: 'Amount' },
              value: { children: { component: 'AMOUNT', value: 100, currency: 'INR' } },
            },
            {
              key: { children: 'Status' },
              value: { children: { component: 'BADGE', text: 'Created', color: 'positive' } },
            },
            { key: { children: 'Link ID' }, value: { children: 'plink_SP2rJtPRhJ5gZu' } },
          ],
        },
      ],
    },
    {
      component: 'TABLE',
      headers: ['Transaction ID', 'Customer', 'Status', 'Amount'],
      rows: [
        [
          { component: 'TEXT', value: 'pay_NxGT5fK8mZ2abc', copyable: true },
          { component: 'TEXT', value: 'alice.johnson@example.com' },
          { component: 'BADGE', value: 'Captured', color: 'positive' },
          { component: 'AMOUNT', value: 1200, currency: 'INR' },
        ],
        [
          { component: 'TEXT', value: 'pay_MwFS4eJ7lY1xyz', copyable: true },
          { component: 'TEXT', value: 'bob.smith@company.org' },
          { component: 'BADGE', value: 'Refunded', color: 'information' },
          { component: 'AMOUNT', value: 850, currency: 'INR' },
        ],
      ],
    },
  ],
};

const WithComponentActionsTemplate: StoryFn<typeof GenUISchemaRenderer> = (): JSX.Element => {
  const [downloadedNodeTag, setDownloadedNodeTag] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // CARD action slot: reads the component's DOM node via componentRef (for PNG capture, etc.)
  const cardActions: GenUIActionSlotRenderer = ({ componentRef }) => (
    <Link
      variant="button"
      icon={DownloadIcon}
      size="medium"
      onClick={() => {
        const node = componentRef.current;
        setDownloadedNodeTag(
          node ? `${node.tagName.toLowerCase()} (${node.offsetWidth}px wide)` : 'no node',
        );
      }}
    >
      Download as PNG
    </Link>
  );

  // TABLE action slot: reads the component's schema (rows/headers) via data (for CSV export, etc.)
  const tableActions: GenUIActionSlotRenderer<TableComponent> = ({ data }) => (
    <Link
      variant="button"
      icon={CopyIcon}
      size="medium"
      onClick={() => {
        const headers = (data.headers ?? []).join(',');
        const rows = (data.rows ?? [])
          .map((row) =>
            // LINK cells carry `text`; all other cell types carry `value`
            row.map((cell) => String('value' in cell ? cell.value : cell.text ?? '')).join(','),
          )
          .join('\n');
        void navigator.clipboard?.writeText(`${headers}\n${rows}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? 'Copied!' : 'Copy as CSV'}
    </Link>
  );

  const componentActions: GenUIComponentActionsRegistry = {
    CARD: cardActions,
    TABLE: tableActions,
  };

  return (
    <Box maxWidth="900px">
      <GenUIProvider config={{ componentActions }}>
        {/* Cast needed: the demo schema is a plain object literal — in real usage the schema
            comes from the LLM as JSON and is validated/typed at the consumer boundary */}
        <GenUISchemaRenderer
          components={(componentActionsSchema.components as unknown) as GenUIComponent[]}
        />
      </GenUIProvider>
      {downloadedNodeTag ? (
        <Box marginTop="spacing.4">
          <Text size="small" color="surface.text.gray.muted">
            CARD action read componentRef.current → {downloadedNodeTag}
          </Text>
        </Box>
      ) : null}
    </Box>
  );
};

export const WithComponentActions = WithComponentActionsTemplate.bind({});

const narrowChartDay = (i: number): string =>
  new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10);

const dailyCollected = (days: number): Array<Record<string, string | number>> =>
  Array.from({ length: days }, (_, i) => ({
    date: narrowChartDay(i),
    Collected: 120000 + ((i * 37) % 11) * 15000,
  }));

/** One CHART node a case. Synthetic data only. */
const narrowChartCases = [
  {
    id: 'line-30-day',
    component: {
      component: 'CHART',
      chartType: 'line',
      title: 'Collected per day, last 30 days',
      xAxis: 'date',
      data: dailyCollected(30),
      valueFormatter: { type: 'currency', currency: 'INR' },
    },
  },
  {
    id: 'area-14-day',
    component: {
      component: 'CHART',
      chartType: 'area',
      title: 'Refunds per day, last 14 days',
      xAxis: 'date',
      data: Array.from({ length: 14 }, (_, i) => ({
        date: narrowChartDay(i),
        Refunds: 18000 + ((i * 29) % 7) * 4500,
      })),
      valueFormatter: { type: 'currency', currency: 'INR' },
    },
  },
  {
    id: 'bar-3-series',
    component: {
      component: 'CHART',
      chartType: 'bar',
      title: 'Payments per day, by status',
      xAxis: 'date',
      data: Array.from({ length: 7 }, (_, i) => ({
        date: narrowChartDay(i),
        Captured: 40 + ((i * 13) % 9) * 5,
        Failed: 4 + (i % 4),
        Refunded: 2 + (i % 3),
      })),
      valueFormatter: { type: 'number' },
    },
  },
  {
    id: 'pie-7-slices',
    component: {
      component: 'CHART',
      chartType: 'pie',
      title: 'Collected by method',
      xAxis: 'method',
      data: [
        { method: 'UPI', value: 520000 },
        { method: 'Card', value: 250000 },
        { method: 'Netbanking', value: 80000 },
        { method: 'Wallet', value: 40000 },
        { method: 'EMI', value: 15000 },
        { method: 'Pay Later', value: 9000 },
        { method: 'Bank transfer', value: 6000 },
      ],
      valueFormatter: { type: 'currency', currency: 'INR' },
    },
  },
  {
    id: 'lakh-y-ticks',
    component: {
      component: 'CHART',
      chartType: 'bar',
      title: 'Collected per month',
      xAxis: 'month',
      data: [
        { month: 'May', Collected: 1850000 },
        { month: 'Jun', Collected: 2420000 },
        { month: 'Jul', Collected: 3150000 },
        { month: 'Aug', Collected: 2780000 },
        { month: 'Sep', Collected: 4600000 },
        { month: 'Oct', Collected: 5240000 },
      ],
      valueFormatter: { type: 'currency', currency: 'INR' },
    },
  },
  {
    id: 'empty',
    component: {
      component: 'CHART',
      chartType: 'line',
      title: 'Disputes per day',
      xAxis: 'date',
      data: [],
      valueFormatter: { type: 'number' },
    },
  },
  {
    id: 'labels-overlap',
    component: {
      component: 'CHART',
      chartType: 'line',
      title: 'No border, labels overlap',
      xAxis: 'date',
      showBorder: false,
      yLabelPosition: 'overlap',
      data: dailyCollected(14),
      valueFormatter: { type: 'currency', currency: 'INR' },
    },
  },
  {
    id: 'labels-right',
    component: {
      component: 'CHART',
      chartType: 'line',
      title: 'No border, labels right',
      xAxis: 'date',
      showBorder: false,
      yLabelPosition: 'right',
      data: dailyCollected(14),
      valueFormatter: { type: 'currency', currency: 'INR' },
    },
  },
];

const narrowChartWidths = ['360px', '800px'] as const;

/**
 * A GenUI CHART sizes itself from the box it renders in: height from width, date labels thinned to fit, lakh and crore ticks for
 * INR, full values in the tooltip (₹1,23,450.00), no legend for one series, and one line for a
 * finished chart with no rows. In a box of 640px or less it has no border, unless the node sets
 * `showBorder`. A node can set `yLabelPosition`. A pie of more than 4 slices, or in a box
 * under 300px, is a list of bars. Each column is a box of a different width.
 */
const ChartInNarrowBoxesTemplate = (): JSX.Element => {
  return (
    <Box display="flex" flexDirection="row" gap="spacing.7" flexWrap="wrap" alignItems="flex-start">
      {narrowChartWidths.map((width) => (
        <Box key={width} width={width} display="flex" flexDirection="column" gap="spacing.7">
          {narrowChartCases.map(({ id, component }) => (
            <Box
              key={id}
              testID={`genui-chart-case-${id}-${width}`}
              display="flex"
              flexDirection="column"
              gap="spacing.3"
              backgroundColor="surface.background.gray.intense"
            >
              <Text size="small" color="surface.text.gray.muted">
                Box {width}
              </Text>
              <GenUIProvider>
                <GenUISchemaRenderer
                  isAnimating={false}
                  components={([component] as unknown) as GenUIComponent[]}
                />
              </GenUIProvider>
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  );
};

export const ChartInNarrowBoxes: StoryFn<typeof ChartInNarrowBoxesTemplate> = () => (
  <ChartInNarrowBoxesTemplate />
);

/**
 * How GenUI lays out the card shapes an LLM sends most often, at a narrow and a wide width.
 *
 * - DIVIDER inside a CARD: 12px a side, the header divider included.
 * - Next to a DIVIDER, the divider's 12px is the only space.
 * - The card's 16px padding is the bottom edge.
 * - INFO_GROUP: label and value on one row, small, values right-aligned.
 * - Long values stay on one line, cut in the middle, with the whole value in a tooltip.
 * - GRID columns are never under 120px, so tiles wrap in a narrow box.
 * - A TABLE in a CARD is flush to the card's sides.
 */
const cardLayoutCases: { name: string; component: GenUIComponent }[] = [
  { name: 'Record', component: cardLayoutSamples.record },
  { name: 'Summary with 3 tiles', component: cardLayoutSamples.summary },
  { name: 'Sections with dividers', component: cardLayoutSamples.sections },
  { name: 'Stacked settlement', component: cardLayoutSamples.stackedSettlement },
  { name: 'Details list', component: cardLayoutSamples.detailsList },
  { name: 'Card with table', component: cardLayoutSamples.cardWithTable },
];

const cardLayoutWidths = ['360px', '520px'] as const;

const CardLayoutTemplate: StoryFn = (): JSX.Element => (
  <Box display="flex" flexDirection="column" gap="spacing.8">
    {cardLayoutCases.map(({ name, component }) => (
      <Box key={name} display="flex" flexDirection="column" gap="spacing.3">
        <Text weight="semibold">{name}</Text>
        <Box display="flex" flexWrap="wrap" gap="spacing.7" alignItems="flex-start">
          {cardLayoutWidths.map((width) => (
            <Box key={width} width={width}>
              <Text size="small" color="surface.text.gray.muted">
                {width}
              </Text>
              <GenUIProvider>
                <GenUISchemaRenderer components={[component]} />
              </GenUIProvider>
            </Box>
          ))}
        </Box>
      </Box>
    ))}
  </Box>
);

export const CardLayout = CardLayoutTemplate.bind({});
CardLayout.storyName = 'Card Layout';
