## Component Name

FunnelChart

## Description

FunnelChart shows how many reach each step of a sequence. It draws one band that flows down (`orientation="vertical"`, the default) or to the right (`orientation="horizontal"`), each step easing from its own count to the next one's, its thickness the count against the largest step. Each step is a step deeper of the funnel's colour, with a 4px gap between steps and rounded corners at the funnel's two ends. Each step shows its count in a chip, its share of the first step and its name. Hovering a step fades the others and shows its count in the tooltip. It is made of `ChartFunnelWrapper` (the container) and `ChartFunnel` (the funnel), and it composes with `ChartTooltip`.

## Important Constraints

- `ChartFunnelWrapper` must contain exactly one `ChartFunnel`, plus an optional `ChartTooltip`. `ChartXAxis`, `ChartYAxis` and `ChartCartesianGrid` don't apply to a funnel
- `data` is one row per step, in funnel order. `ChartFunnel`'s `dataKey` names the count and `nameKey` names the step
- Counts that are missing, negative or not numbers are treated as 0
- If every count is 0, or `data` is empty, nothing is drawn
- A step with a count of 0 has no band; its name, count and `0%` still show
- If the first step is 0, the labels show step names and counts without a share
- `color` accepts only categorical color tokens. Each step is a step deeper of it: from 32% to full in light mode, 48% to full in dark
- A vertical funnel shows the counts on its left and the names on its right; a horizontal one shows the counts above and the names below. Long names are shortened to fit, and the full name is in the tooltip
- In a horizontal funnel, once one count is wider than its step, every count is shown short (`48210` as `48K`). A count or share that still does not fit is hidden. The tooltip and the screen reader label keep the exact count
- The tooltip works on hover only. Recharts' funnel has no keyboard tooltip
- Each step is an `img` named with its label, so screen readers can read the steps
- `ChartFunnelWrapper` throws unless it has exactly one `ChartFunnel` child, or if no data row has the `dataKey` or the `nameKey`
- Web only. On React Native the wrapper throws an error

## TypeScript Types

```typescript
type ChartFunnelWrapperProps = {
  /** One row per step, in funnel order */
  data: { [key: string]: string | number | null | undefined }[];
  /** One `<ChartFunnel>`, plus an optional `<ChartTooltip>` */
  children: React.ReactNode;
  /**
   * Which way the funnel flows: down from the first step, or to the right
   * @default 'vertical'
   */
  orientation?: 'vertical' | 'horizontal';
} & BoxProps &
  TestID &
  DataAnalyticsAttribute;

type ChartFunnelProps = {
  /** Key of the count in each row of the wrapper's `data` */
  dataKey: string;
  /**
   * Key of the step name in each row of the wrapper's `data`
   * @default 'name'
   */
  nameKey?: string;
  /**
   * Colour of the funnel. Each step is a step deeper of it; hovering a step fades the others
   * @default 'data.background.categorical.blue.intense' ('blue.strong' in dark mode)
   */
  color?: ChartsCategoricalColorToken;
};
```

## Usage Guidelines

- Use FunnelChart for an ordered sequence where each step is a subset of the one before, like checkout, onboarding or a support flow
- Use BarChart when the categories are not a sequence, and SankeyChart when the flow branches
- Give the wrapper a parent with a fixed height
- A vertical funnel's band takes at most 60% of the width, so the names have room on its right

## Examples

### Basic Funnel Chart

```tsx
import React from 'react';
import { Box, ChartFunnelWrapper, ChartFunnel, ChartTooltip } from '@razorpay/blade/components';

function AbandonedCartFunnel() {
  const steps = [
    { step: 'Carts abandoned', count: 34 },
    { step: 'Calls made', count: 19 },
    { step: 'Calls connected', count: 19 },
    { step: 'Ordered within 24 hours', count: 5 },
  ];

  return (
    <Box width="100%" height="300px">
      <ChartFunnelWrapper data={steps}>
        <ChartTooltip />
        <ChartFunnel dataKey="count" nameKey="step" />
      </ChartFunnelWrapper>
    </Box>
  );
}

export default AbandonedCartFunnel;
```

### Custom Color

```tsx
import React from 'react';
import { Box, ChartFunnelWrapper, ChartFunnel, ChartTooltip } from '@razorpay/blade/components';

function ConversionFunnel() {
  const steps = [
    { step: 'Opened checkout', count: 4200 },
    { step: 'Entered card', count: 1800 },
    { step: 'Paid', count: 1320 },
  ];

  return (
    <Box width="100%" height="240px">
      <ChartFunnelWrapper data={steps}>
        <ChartTooltip />
        <ChartFunnel
          dataKey="count"
          nameKey="step"
          color="data.background.categorical.green.moderate"
        />
      </ChartFunnelWrapper>
    </Box>
  );
}

export default ConversionFunnel;
```
