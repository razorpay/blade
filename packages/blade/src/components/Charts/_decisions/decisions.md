# Charts API

Chart is a container that represent data in a graphical format in a container.

This document outlines the API of Charts component.

<img src="./images/bar-chart-design.png" alt="Bar Chart Design"  height="400" width="600"/>

---

- [Charts](#charts)
  - [Design](#1-design)
  - [Anatomy](#2-anatomy)
  - [API Specifications](#3-api-specifications)
    - [`LineChart`](#33-line-chart)
    - [`AreaChart`](#34-area-chart)
    - [`BarChart`](#35-bar-chart)
    - [`DonutChart`](#36-donut-chart)
    - [`SankeyChart`](#37-sankey-chart)
    - [`FunnelChart`](#38-funnel-chart)
  - [Open questions](#4-open-questions)

---

## 1\. Design

- Figma Design[ Line](https://www.figma.com/design/jubmQL9Z8V7881ayUD95ps/Blade-DSL?node-id=92678-188716&p=f&m=dev), [Area](https://www.figma.com/design/jubmQL9Z8V7881ayUD95ps/Blade-DSL?node-id=92678-188716&p=f&m=dev), [Bar](https://www.figma.com/design/jubmQL9Z8V7881ayUD95ps/Blade-DSL?node-id=92678-188719&p=f&m=dev), [Donut](https://www.figma.com/design/jubmQL9Z8V7881ayUD95ps/Blade-DSL?node-id=92678-188718&p=f&m=dev) Charts.

[More on design and requirements](./requirement.md)

## 2\. Anatomy

 <img src="./images/areaChart.png" alt="Area Chart Design"  height="400" width="600"/>

**Components:**

- `ResponsiveContainer` (The main responsive wrapper for all charts)(We decided to merge it with the Chart Type Wrapper)
  - **Chart Type Wrapper** (for `LineChart`, `AreaChart`, `BarChart`, `DonutChart`)
    - **Data Mark Components** (The visual representation of your data)
      - `Line` (For Line Charts)
      - `Area` (For Area Charts)
      - `Bar` (For Bar Charts)
      - `Pie` (For Pie/Donut Charts)
    - **Axis & Grid Components** (For Cartesian charts like Line, Area, and Bar)
      - `XAxis`
      - `YAxis`
      - `CartesianGrid`
      - `ReferenceLine`
    - **Accessory Components** (For context and interactivity, used in most charts)
      - `Tooltip`

## 3\. API Specifications

### 3.1\. Composition API (Recommended 🥇)

- **Maximum flexibility and control** over chart composition and behavior.

  - Familiar developer experience with direct mapping to `recharts` API.
  - Strong TypeScript support with excellent autocompletion.
  - Extensible and future-proof - easy to add new chart types.
  - Composable and reusable components for building higher-level abstractions.

- While development we saw we were exporting components like `Line`, `Area` which might have confliting names with other component so we decided to add `Chart` prefix and rename chart container to ChartWrapper. (eg - `LineChart` will be name to `ChartLineWrapper`)

```tsx
import {
  ChartLineWrapper,
  ChartCartesianGrid,
  ChartXAxis,
  ChartYAxis,
  ChartTooltip,
  ChartLegend,
  ChartArea,
} from '@razorpay/blade/charts';

// A simple stacked Area Chart example
<ChartLineWrapper data={chartData}>
  <ChartCartesianGrid />
  <ChartXAxis dataKey="month" />
  <ChartYAxis />
  <ChartTooltip />
  <ChartLegend />
  <ChartArea dataKey="teamA" name="Team A" stackId="1" />
  <ChartArea dataKey="teamB" name="Team B" stackId="1" />
</ChartLineWrapper>;
```

### 3.2\. Alternative API Structures

<details>
<summary>View Alternative (Not Recommended) APIs</summary>

#### 3.2.1\. Hybrid API (Prop & Config Driven)

This approach combines component props for high-level control with configuration objects for detailed specifications.

#### Example -

```ts
// Import statement
import { AreaChart } from '@razorpay/blade/charts';
const areaConfig = [
  {
    dataKey: 'teamA',
    name: 'Team A Users', // name in legend
    color: 'theme.charts.dummy.red',
  },
  {
    dataKey: 'teamB',
    name: 'Team B Users',
    color: 'theme.charts.dummy.blue',
  },
];

const referenceLineDefinitions = [{ y: 2200, label: 'Avg: 2,200' }];

const yAxisConfig = [
  { value: 0, label: '0' },
  { value: 500, label: '500' },
  // more data
];

<AreaChart
  data={chartData}
  areaConfig={areaConfig}
  xAxisDataKey="month"
  yAxisConfig={yAxisConfig}
  yAxisLabel="Active users" // Controls the axis title
  xAxisLabel="Month" // Controls the axis title
  referenceLineDefinitions={referenceLineDefinitions}
  showLegend={true}
  showTooltip={true}
  connectNulls={true}
  isStacked={true}
  tinyAreaChart={false}
/>;
```

- **Pros**
  - All configuration options are available at the component level.
  - Strong TypeScript autocompletion for all props.
  - Easy to understand what each prop does.
  - Custom components (like tooltips) are easily passed as props.
- **Cons**
  - Can become verbose with many configuration options.
  - The props list can get long for complex charts.

[More on alternative API](./alternativeApi1.md)

#### 3.2.2\. Config-Driven API

This approach consolidates all chart settings into a single config object. It keeps JSX clean but can make the API less discoverable and harder to type-check effectively.

This approach consolidates all chart settings into a single `config` object.

#### 3.2.3\. For Area Chart -

```ts
const chartConfig = {
  data: chartData,
  xAxis: {
    dataKey: 'month',
    label: 'Month',
  },
  yAxis: {
    label: 'Active users',
    config: [
      { value: 0, label: '0' },
      { value: 1000, label: '1K' },
    ],
  },
  areas: [
    { dataKey: 'teamA', name: 'Team A Users', stackId: '1' },
    { dataKey: 'teamB', name: 'Team B Users', stackId: '1' },
  ],
  referenceLines: [{ y: 2200, label: 'Target: 2,200' }],
  options: {
    showGrid: true,
    showTooltip: true,
    showLegend: true,
    tinyChart: false,
    connectNulls: false,
    isStacked: true,
  },
};

<AreaChart config={chartConfig} />;
```

- **Pros**
  - Provides a single source of truth for chart configuration.
  - Easy to serialize/deserialize for storage or dynamic generation.
  - Keeps the JSX clean with minimal props.
- **Cons**
  - Less discoverable API. Developers need to inspect the config object to know what options are available.
  - Nested objects can become complex and hard to manage.
  - Passing custom React components (like a tooltip) is more difficult.
  - TypeScript autocompletion is less effective within a deeply nested object.

[More on alternative API](./alternativeApi2.md)

</details>

### 3.3\. Line Chart

<img src="./images/linechart.png" alt="Line Chart Design"  height="400" width="600"/>

[Use Cases](./requirement.md#11-line-chart)

| Prop                | Type                                                              | Required | Default       | Description                                                                                                                                                               |
| ------------------- | ----------------------------------------------------------------- | -------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dataKey`           | `string`                                                          | ✅       | -             | The key used to identify the data value for this line in the dataset                                                                                                      |
| `name`              | `string`                                                          | ✅       | -             | The display name for the line, shown in legend and tooltips                                                                                                               |
| `type`              | `'step' \| 'stepAfter' \| 'stepBefore' \| 'linear' \| 'monotone'` | ❌       | `'linear'`    | The interpolation type for connecting data points                                                                                                                         |
| `dot`               | `React.ReactNode`                                                 | ❌       | `undefined`   | Custom component for rendering dots on the line                                                                                                                           |
| `activeDot`         | `React.ReactNode`                                                 | ❌       | `undefined`   | Custom component for rendering the active (hovered) dot                                                                                                                   |
| `connectNulls`      | `boolean`                                                         | ❌       | `false`       | Whether to bridge gaps (null data points). `false` = hard gap (use for genuine outages), `true` = connect across nulls (see `connectNullsStyle`)                          |
| `connectNullsStyle` | `'solid' \| 'dashed'`                                             | ❌       | `'solid'`     | Style of the bridge drawn across nulls when `connectNulls` is `true`. `'dashed'` keeps real data solid while drawing the no-data stretch dashed (no data for that period) |
| `showLegend`        | `boolean`                                                         | ❌       | `true`        | Whether to show the legend for this line                                                                                                                                  |
| `color`             | `BladeColorToken`                                                 | ❌       | Auto-assigned | Color token for the line (automatically assigned from palette if not provided)                                                                                            |
| `strokeStyle`       | `'solid' \| 'dotted' \| 'dashed'`                                 | ❌       | `'solid'`     | Line stroke style for forecast or emphasis                                                                                                                                |

- Apart from this we would be exposing all the event handlers provided by recharts like `onCopy`, `onCopyCapture`, `onCut`, `onDrag` , `onMouseUp` , `onMouseDown` etc.

> **LineChart Margin:** The `margin` prop from LineChart will not be exposed to developers. We will use predefined values that align with our design system.

> **Restrict max Lines :** We will add a check for max. lines In Chart Container.(design will tell the number of max lines).
> if more than decided number of max lines, we will show an error message.

> **Color Handling:** Line Charts will not support sequential colors. A limited, curated palette of theme colors will be available. Colors are automatically assigned from the predefined palette if not specified.

Example -

```ts
import {
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Line,
  ReferenceLine,
} from '@razorpay/blade/charts';

// Simple Line Chart
// Line
<ChartLineWrapper data={chartData}>
  <ChartCartesianGrid />
  <ChartXAxis dataKey="month" />
  <ChartYAxis />
  <ChartTooltip content={<CustomTooltip />} />
  <ChartLegend />
  <ChartLine dataKey="teamA" name="Team A" type="solid" />
  <ChartLine dataKey="teamB" name="Team B" type="solid" />
  <ChartReferenceLine y={2200} label="Minimum" color="theme.charts.grey" />
</ChartLineWrapper>;
```

<details>
<summary>More examples</summary>

```ts

import {
  ChartLineWrapper,
  ChartXAxis,
  ChartYAxis,
  ChartTooltip,
  ChartLegend,
  ChartLine,
  ChartReferenceLine,
} from '@razorpay/blade/charts';


// Tiny Line Chart
     <ChartLineWrapper data={chartData}>
       <ChartLine
         dataKey="teamA"
         type="solid"
         color="theme.charts.grey"
       />
     </ChartLineWrapper>

 // ForeCast line chart
      <ChartLineWrapper data={forecastData}>
          <ChartCartesianGrid/>
            <ChartXAxis dataKey="date" />
              <ChartYAxis />
              // This would be a custom tooltip from blade
              <ChartTooltip />
              <ChartLegend />
              <ChartLine
                dataKey="historical"
                name="Historical Data"
                connectNulls={true}
              />
              <ChartLine
                dataKey="forecast"
                name="Forecast"
                type="solid"
                connectNulls={true}
                showLegend={false}
              />
      </ChartLineWrapper>
```

</details>

### 3.4\. Area Chart

<img src="./images/areaChart.png" alt="Area Chart Design"  height="400" width="600"/>

[Use Cases](./requirement.md#12-area-chart)

#### Area Props

| Prop                | Type                                                              | Required | Default       | Description                                                                                                                                                                                                                       |
| ------------------- | ----------------------------------------------------------------- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dataKey`           | `string`                                                          | ✅       | -             | The key used to identify the data value for this area in the dataset                                                                                                                                                              |
| `name`              | `string`                                                          | ✅       | -             | Display name for the area, shown in legend and tooltips                                                                                                                                                                           |
| `type`              | `'step' \| 'stepAfter' \| 'stepBefore' \| 'linear' \| 'monotone'` | ❌       | `'linear'`    | The interpolation type for connecting data points in the area                                                                                                                                                                     |
| `stackId`           | `string \| number`                                                | ❌       | `undefined`   | Identifier used to group areas into a stack. Areas with the same stackId will be stacked. Required when using multiple areas                                                                                                      |
| `connectNulls`      | `boolean`                                                         | ❌       | `false`       | Whether to bridge gaps (null data points). `false` = hard gap (use for genuine outages), `true` = bridge the gap with a line while keeping the fill gapped underneath (see `connectNullsStyle`)                                   |
| `connectNullsStyle` | `'solid' \| 'dashed'`                                             | ❌       | `'solid'`     | Style of the bridge line drawn across nulls when `connectNulls` is `true`. In both cases there's no fill under the no-data stretch — `'solid'` bridges with a solid line, `'dashed'` with a dashed line (no data for that period) |
| `color`             | `BladeColorToken`                                                 | ❌       | Auto-assigned | Color token for the area fill (automatically assigned from palette if not provided)                                                                                                                                               |

- Apart from this we would be exposing all the event handlers provided by recharts like `onCopy`, `onCopyCapture`, `onCut`, `onDrag` , `onMouseUp` , `onMouseDown` etc.

> **AreaChart Margin:** The `margin` prop from AreaChart will not be exposed to developers. We will use predefined values that align with our design system.

> **Restrict max Area :** We will add a check for max. area In Chart Container.(design will tell the number of max area).
> if more than decided number of max area, we will show an error message.

> **Stacking Behavior:** Areas do not stack by default: each area without a `stackId` draws from zero, so its line shows its own value. To stack areas, pass the same `stackId` to each of them.

> **Color Handling:** Area Charts will not support sequential colors. A limited, curated palette of theme colors will be available. Colors are automatically assigned from the predefined palette if not specified.

Example -

```ts
import {
  ChartAreaWrapper,
  ChartCartesianGrid,
  ChartXAxis,
  ChartYAxis,
  ChartTooltip,
  ChartLegend,
  ChartArea,
  ChartReferenceLine,
} from '@razorpay/blade/charts';

// Simple Area Chart
<ChartAreaWrapper data={chartData}>
  <ChartCartesianGrid />
  <ChartXAxis dataKey="month" />
  <ChartYAxis />
  <ChartTooltip />
  <ChartArea dataKey="teamA" name="Team A" />
</ChartAreaWrapper>;
```

<details>
<summary> More Examples </summary>

```ts

import {
  ChartAreaWrapper,
  ChartCartesianGrid,
  ChartXAxis,
  ChartYAxis,
  ChartTooltip,
  ChartLegend,
  ChartArea,
  ChartReferenceLine,
} from '@razorpay/blade/charts';


// Stacked Area Chart
     <ChartAreaWrapper data={chartData}>
       <ChartCartesianGrid />
       <ChartXAxis dataKey="month" />
       <ChartYAxis />
       <ChartTooltip />
       <ChartLegend />
       <ChartArea
         dataKey="teamA"
         name="Team A"
         stackId="1"
       />
       <ChartArea
         dataKey="teamB"
         name="Team B"
         stackId="1"
       />
     </ChartAreaWrapper>

 // Tiny Area Chart
      <ChartAreaWrapper data={chartData}>
          <ChartArea
            dataKey="pv"
            type="monotone"
          />
      </ChartAreaWrapper>

```

</details>

### 3.5\. Bar Chart

<img src="./images/barChart.png" alt="Bar Chart Design"  height="400" width="600"/>

[Use Cases](./requirement.md#13-bar-chart)

#### Bar Props

| Prop        | Type                            | Required | Default         | Description                                                                            |
| ----------- | ------------------------------- | -------- | --------------- | -------------------------------------------------------------------------------------- |
| `dataKey`   | `string`                        | ✅       | -               | The key used to identify the data value for this bar in the dataset                    |
| `name`      | `string`                        | ❌       | `dataKey` value | Display name for the bar, shown in legend and tooltips                                 |
| `color`     | `BladeColorToken`               | ❌       | Auto-assigned   | Color token for the bar (maps to `fill` prop internally)                               |
| `stackId`   | `string`                        | ❌       | `undefined`     | Identifier used to group bars into a stack. Bars with the same stackId will be stacked |
| `activeBar` | `React.ReactElement \| boolean` | ❌       | `false`         | Custom component or boolean to enable active state styling when bar is hovered         |
| `label`     | `React.ReactElement \| boolean` | ❌       | `false`         | Custom component or boolean to display labels on bars                                  |

- Apart from this we would be exposing all the event handlers provided by recharts like `onCopy`, `onCopyCapture`, `onCut`, `onDrag` , `onMouseUp` , `onMouseDown` etc.

#### Per-bar reference range (Industry SR)

A bar can be measured against a min–max range for the same category — the industry's percentile
band for that period. In a grouped chart every bar can carry its own range, so the ranges are
revealed **on hover, one at a time**: several translucent bands behind opaque grouped bars read as
mush, and only the hovered bar's range is being asked about.

| Prop (on `ChartBar`) | Type      | Default            | Description                                             |
| -------------------- | --------- | ------------------ | ------------------------------------------------------- |
| `rangeLowerDataKey`  | `string`  | -                  | Lower (min) bound key; band shows when this + upper set |
| `rangeUpperDataKey`  | `string`  | -                  | Upper (max) bound key                                   |
| `rangeName`          | `string`  | `'Industry range'` | Legend + tooltip label for this bar's range             |
| `rangeColor`         | color tok | the bar's colour   | Band fill; defaults to the bar's resolved colour        |
| `showRangeLegend`    | `boolean` | `false`            | Legend swatch for the band; off since it's hover-only   |

- Hovering a bar fades the other series and shades the hovered category, so the revealed band reads
  against its own bar. This per-series fade applies **only** to charts that declare a band — a plain
  grouped bar chart keeps the category-wide highlight it has always had, since there is nothing for
  the fade to reveal. The category fade and the series fade are combined with `min`, not multiplied:
  a bar that is both the wrong series and the wrong category would otherwise land at `0.2 × 0.2` and
  disappear.
- The fade **eases** over `motion.duration.quick` (200ms) on `motion.easing.standard`, both ways, and
  is instant with reduced motion. A CSS transition can't do it: Recharts redraws every bar whenever
  the pointer moves to another category, so each new bar would start already faded. `useEasedFade`
  remembers how far each bar's fade has got and eases the new bar on from there (Web Animations API).
- The **tooltip** shows the bar's value plus a `low–high` range row — for a standalone band too, not
  just per-bar ranges. The band's label comes from one shared default
  (`REFERENCE_BAND_DEFAULT_NAME` / `BAR_RANGE_DEFAULT_NAME`) applied at **both** the legend and
  `rangeMap`: the two surfaces reach the name by different routes, so a default applied in only one
  of them leaves the same band labelled two different ways.
- Use a standalone `<ChartReferenceBand>` instead when there is a single range for the whole chart
  (the unfiltered case) — that one is always visible and gets a legend swatch by default.
- **Geometry:** the range's **y** comes from two invisible bound series so it folds into the
  y-domain and a band taller than the bars is never clipped. Its **x** is re-anchored to the owning
  series' bar centres, read from the rendered bar rects — a bound series sits at the _category_
  centre, which would stack every band on the same x in a grouped chart. Edges follow the same
  monotone curve as the line chart's band (through every bound, never past one) and run flat out to
  both plot edges. The band is a soft top-to-bottom fade in its colour (80% to 24%), and the flat
  stretches before the first bar and after the last fade out to the edges. A bar's own band
  defaults to the faintest step of the bar's colour (`.faint`; `.intense` for gray, whose lighter
  steps are near white), like the chart-wide band's
  `blue.faint`, so it sits behind the bars; `rangeColor` overrides it. See
  _Bar Chart with Reference Band_ and _Grouped Bar Chart with Multiple Reference Bands_ stories.

**Accessibility.** The per-bar band is revealed by hover, which is a pointer-only affordance: there
is no keyboard focus path to it and nothing on touch. It is therefore treated as a **visual
enhancement, not the carrier of the information** — every value the band encodes is also in the
tooltip as a `low–high` row, and the standalone chart-wide band additionally carries a legend
swatch. Revealing a per-bar band on keyboard focus is a genuine gap and an open design-system ask;
it needs bars to become focusable, which is shared chart behaviour rather than a band concern.

**Known limits**, each of which fails closed (no band) rather than drawing one in the wrong place:

- **Horizontal layout only.** Bar centres are read from each rect's `x`/`width`, the plot extent
  from the x-axis line, the shaded column is vertical, and the path is extended to the left/right
  plot edges. Under `layout="vertical"` every one of those is wrong, so the band is skipped.
- **String `dataKey` only.** Recharts allows `string | number | ((obj) => any)`; the band names its
  series with a className derived from the key, which only a string can produce.
- **Web only.** `BarChart.native.tsx` has no band layer, so the `range*` props are accepted and
  ignored there. Flagged with `@platform web` on each prop until parity lands.

**Sparse ranges.** A row may have no bound — a `null`, or simply no key. The bound series render
with `connectNulls`, so Recharts drops those points from the rendered path
(`Curve.js`: `points.filter(defined)`), while a null bar still emits a zero-height rect
(`Bar.js`: `height = isNan(computedHeight) ? 0 : computedHeight`). Anchors and bars therefore stop
agreeing by array position as soon as the data has a gap. Anchors are mapped back to their **data
row** via `getDefinedNumericPoints` and anchored to `centres[row]`, so a gap costs only that one
anchor instead of silently dropping the whole series back to category centres — which in a grouped
chart would stack every band on the same x. If the anchor count and the defined-row count ever
disagree, the model of Recharts' output is wrong: that warns in dev rather than drawing in the
wrong place.

> Note the two charts type `data` differently — `ChartLineWrapper` takes
> `{ [key: string]: unknown }` (and its own stories pass `null`), while `ChartBarWrapper` takes
> `{ [key: string]: string | number }`, which cannot express a missing bound. The runtime path is
> reachable either way, since an absent key is `undefined`. Reconciling the two is an open ask.

> **Colors** : In case of Bar Charts We would be handling both Categorical and Sequential color. Also there will be a limit on Sequential Colors.
> For that, best would be to have an internal check how many colors are already used.

> **Note:** BarChart has this `margin` prop which allows user to set margin from ResponsiveContainer. We won't be exposing that. We would have predefined values.

> **Restrict max Bar :** We will add a check for max. bars In Chart Container.(design will tell the number of max bars).
> if more than decided number of max bars, we will show an error message.

Example -

```tsx
import {
  ChartBarWrapper,
  ChartBar,
  ChartCartesianGrid,
  ChartXAxis,
  ChartYAxis,
  ChartTooltip,
  ChartLegend,
  ChartLabelList,
} from '@razorpay/blade/charts';

// Simple Bar Chart
<ChartBarWrapper data={chartData}>
  <ChartCartesianGrid vertical={false} />
  <ChartXAxis dataKey="name" />
  <ChartYAxis />
  <ChartTooltip />
  <ChartLegend />
  <ChartBar dataKey="seriesA" name="Series A" color="surface.action.primary.default" />
  <ChartBar dataKey="seriesB" name="Series B" color="surface.action.secondary.default" />
</ChartBarWrapper>;
```

#### Additional Notes

> **Responsive Container :** The `ResponsiveContainer` may have other options like actions, onResize, onResizeEnd, etc. will write a separate API doc after discussion with design.

> **Restrict passing <Defs/> in Recharts :** We will not allow developers to pass <Defs/> in Recharts. Since We would be controlling colors , gradient in our own way.

> **Animation :** We will handle Animations like Entry , Exit or Hover internally in line , area , bar and donut charts (if any).

<details>
<summary> More Examples </summary>

```ts

import {
  ChartBarWrapper,
  ChartBar,
  ChartCartesianGrid,
  ChartXAxis,
  ChartYAxis,
  ChartTooltip,
  ChartLegend,
  ChartLabelList,
} from '@razorpay/blade/charts';


// Stacked Bar Chart
  <ChartBarWrapper data={chartData}>
    <ChartCartesianGrid vertical={false} />
    <ChartXAxis dataKey="name" />
    <ChartYAxis />
    <ChartTooltip />
    <ChartLegend />
    {/* Both bars share the same stackId */}
    <ChartBar dataKey="seriesA" stackId="a" name="Series A" color="surface.action.primary.default" />
    <ChartBar dataKey="seriesB" stackId="a" name="Series B" color="surface.action.secondary.default" />
  </ChartBarWrapper>

// Bar Chart with different Layout.
  {/* The key is layout="vertical" */}
  <ChartBarWrapper data={chartData} layout="vertical" margin={{ left: 30 }}>
    <ChartCartesianGrid horizontal={false} />
    {/* Axes are swapped: XAxis is numeric, YAxis is categorical */}
    <ChartXAxis type="number" />
    <ChartYAxis dataKey="name" type="category" />
    <ChartTooltip />
    <ChartLegend />
    <ChartBar dataKey="seriesA" name="Series A" color="surface.action.primary.default" />
  </ChartBarWrapper>

// Custom Label Bar Chart (note: high chance we might not need this.)
    <ChartBarWrapper data={chartData}>
        <ChartXAxis dataKey="name" />
        <ChartYAxis />
        <ChartBar dataKey="seriesA" name="Series A" color="surface.action.primary.default">
            {/* Blade will provide a styled LabelList component */}
            <LabelList dataKey="seriesA" position="top" />
        </ChartBar>
    </ChartBarWrapper>
```

</details>

### 3.6\. Donut Chart

<img src="./images/donut.png" alt="Donut Chart Design"  height="400" width="600"/>

[Use Cases](./requirement.md#14-donut-chart)

| Prop          | Type                                                       | Required | Default    | Description                                                                  |
| ------------- | ---------------------------------------------------------- | -------- | ---------- | ---------------------------------------------------------------------------- |
| `dataKey`     | `string`                                                   | ✅       | -          | The key used to identify the data value for each slice                       |
| `nameKey`     | `string`                                                   | ✅       | -          | The key used to identify the name/label for each slice                       |
| `data`        | `{ [key: string]: string \| number }[]`                    | ✅       | -          | Array of data objects containing the pie chart data                          |
| `cx`          | `string \| number`                                         | ✅       | -          | The x-coordinate of the center of the pie chart                              |
| `cy`          | `string \| number`                                         | ✅       | -          | The y-coordinate of the center of the pie chart                              |
| `radius`      | `'small' \| 'medium' \| 'large' \| 'extraLarge' \| 'none'` | ❌       | `'medium'` | Controls the inner and outer radius values internally to create donut charts |
| `activeShape` | `React.ReactElement \| ((props: any) => React.ReactNode)`  | ❌       | -          | Custom component or render function for the active (hovered) pie slice       |
| `centerText`  | `string`                                                   | ❌       | -          | Text to display in the center of the donut chart                             |
| `type`        | `donut \| pie`                                             | ❌       | `donut`    | Type of chart to render. (Pie Chart will be supported in future)             |

Example -

```ts
import {
  ChartPieWrapper,
  ChartPie,
  ChartCell,
  ChartTooltip,
  ChartLegend,
} from '@razorpay/blade/charts';



// 1. Donut Chart
  <ChartPieWrapper>
    <ChartPie
      data={data}
      dataKey="value"
      nameKey="name"
      cx="50%"
      cy="50%"
      radius="small"
    >
       {/* ... <Cell /> components ... */}
    </ChartPie>
  </ChartPieWrapper>

// 2. Donut with Text in Center
// This pattern can be achieved by adding a custom <text> element.
  <ChartPieWrapper>
    <ChartPie
      data={data}
      dataKey="value"
      radius="large"
      centerText="₹1.05L"
    >
       {/* ... <Cell /> components ... */}
    </ChartPie>
  </ChartPieWrapper>
```

> **Note** - You might think why we have named it pie chart if it's donut chart ? So we have decided to have Donut variant of pie chart only. (Pie Chart will be supported in future). We just want to keep this api future proof. In When we enable it you can use it as pie chart.

### 3.7\. Sankey Chart

A flow diagram that shows how a quantity is distributed across multiple stages — node height is proportional to volume, link width is proportional to flow between source and target. Suitable for payment routing, funnel analysis, and budget allocation.

On web the layout runs through Blade's own engine (`SankeyChart/layout.ts`), a line-for-line port of the recharts `<Sankey>` algorithm — the same depth assignment, initial placement, collision resolution and relaxation rounds, pinned by a parity test against recharts. Owning the layout is what lets the chart reserve room for every label and keep one scale across a folded and an expanded graph (see _Grouping small nodes_ below), which recharts does not expose. Rendering is React SVG; the tooltip is Blade's own overlay. Native has used a Blade layout engine since its introduction.

Uses a `ChartSankeyWrapper` + `ChartSankey` composition pattern, consistent with DonutChart.

#### `ChartSankeyWrapper` Props

| Prop                | Type                          | Required | Default         | Description                                                                     |
| ------------------- | ----------------------------- | -------- | --------------- | ------------------------------------------------------------------------------- |
| `children`          | `React.ReactElement`          | ✅       | —               | Must be exactly one `<ChartSankey>` element                                     |
| `showTooltip`       | `boolean`                     | ❌       | `true`          | Show a tooltip on node/link hover                                               |
| `colorTheme`        | `ColorTheme`                  | ❌       | `'categorical'` | Colour palette — `'categorical'` today; `'sequential'` planned                  |
| `nodeColorOverride` | `ChartsCategoricalColorToken` | ❌       | —               | Override all node bar colors with a single Blade token                          |
| `linkColorOverride` | `ChartsCategoricalColorToken` | ❌       | —               | Override all link ribbon colors with a single Blade token                       |
| `testID`            | `string`                      | ❌       | —               | `data-testid` for the wrapper element                                           |
| `...BoxProps`       | `BoxProps`                    | ❌       | `height="100%"` | All Blade Box layout props — use `height` / `width` to size the chart container |

#### `ChartSankey` Props

| Prop                         | Type                                                   | Required | Default                  | Description                                                                                                              |
| ---------------------------- | ------------------------------------------------------ | -------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `data`                       | `{ nodes: SankeyDataNode[]; links: SankeyDataLink[] }` | ✅       | —                        | Flat node list and directed flow connections                                                                             |
| `showLabels`                 | `boolean`                                              | ❌       | `true`                   | Show labels to the right of each node bar                                                                                |
| `showLabelChip`              | `boolean`                                              | ❌       | `true`                   | Render labels as Blade chip cards; `false` renders plain SVG text                                                        |
| `showPercentage`             | `boolean`                                              | ❌       | `true`                   | Show percentage of total flow alongside value in each label                                                              |
| `labelUnit`                  | `string`                                               | ❌       | —                        | Unit string appended to node value, e.g. `"txn"` or `"₹M"`                                                               |
| `labelDensity`               | `'normal' \| 'compact'`                                | ❌       | `'normal'`               | Chip height: 28px, or 20px for columns of many thin nodes (web)                                                          |
| `showColorIndicator`         | `boolean`                                              | ❌       | `false`                  | Start each label with a dot in the node's colour (web)                                                                   |
| `formatValue`                | `(value: number) => string`                            | ❌       | Indian notation (k/L/Cr) | Custom value formatter for node labels                                                                                   |
| `groupNodesBelow`            | `number`                                               | ❌       | —                        | Group nodes under this share (%) into one "Other" node per column (web)                                                  |
| `formatGroupLabel`           | `({ groupDepth, members }) => string`                  | ❌       | `Other (n)`              | Label of a group node                                                                                                    |
| `defaultExpandedGroupDepths` | `number[]`                                             | ❌       | `[]`                     | Groups that start expanded (uncontrolled), keyed by zero-based column depth (mirrors Accordion's `defaultExpandedIndex`) |
| `expandedGroupDepths`        | `number[]`                                             | ❌       | —                        | Expanded groups (controlled); keyed by column depth like `defaultExpandedGroupDepths`                                    |
| `onExpandChange`             | `(event: SankeyGroupExpandEvent) => void`              | ❌       | —                        | Called when a group is expanded or folded                                                                                |
| `onNodeClick`                | `(node: SankeyDataNode, index: number) => void`        | ❌       | —                        | Called when a node bar is clicked (never for a group node)                                                               |
| `onLinkClick`                | `(link: SankeyDataLink, index: number) => void`        | ❌       | —                        | Called when a link ribbon is clicked (never for a ribbon merged into a group)                                            |

Labels on web are always a single line. A name that does not fit the 200px label budget is truncated with an ellipsis (the value text is kept whole; the tooltip shows the full name), a share between 0 and 1 percent reads `<1%`, and the chart reserves right margin only for the last column's labels.

Example —

```tsx
import { ChartSankeyWrapper, ChartSankey } from '@razorpay/blade/components';

<Box height="420px">
  <ChartSankeyWrapper showTooltip>
    <ChartSankey
      data={{
        nodes: [
          { id: 'total', name: 'Total' },
          { id: 'upi', name: 'UPI' },
          { id: 'card', name: 'Card' },
          { id: 'success', name: 'Successful' },
          { id: 'failed', name: 'Failed' },
        ],
        links: [
          { source: 'total', target: 'upi', value: 4000 },
          { source: 'total', target: 'card', value: 3200 },
          { source: 'upi', target: 'success', value: 3500 },
          { source: 'upi', target: 'failed', value: 500 },
          { source: 'card', target: 'success', value: 2800 },
          { source: 'card', target: 'failed', value: 400 },
        ],
      }}
      labelUnit="txn"
    />
  </ChartSankeyWrapper>
</Box>;
```

> **Note:** `ChartSankeyWrapper` inspects its `ChartSankey` child to extract `data.nodes` and compute `dataColorMapping` before rendering — matching the `ChartDonutWrapper` pattern exactly. Node `id` fields are used as stable keys in links; `name` is the display label. Per-node `color` prop (optional) takes palette precedence but is overridden by `nodeColorOverride`.

#### Grouping small nodes (web)

A long tail of thin nodes crowds a column and stacks its labels. `groupNodesBelow` folds every node whose share of the total (the root nodes' outflow, the same denominator the label percentage uses) is below the given percentage into one synthetic node per column, labelled `Other (n)` by default. The rules, chosen so the fold never hides information the reader needs:

- A group needs at least two members — a lone small node stays.
- Root nodes are never grouped, and a node opts out with `isGroupable: false` (outcome statuses in a payment flow, for example).
- Ribbons that touched a member are re-pointed to the group and summed per source/target pair, so a group in one column can flow into a group in the next.
- The group node is drawn in neutral grey (`data.background.categorical.gray.intense`), never a palette colour, and its label carries a chevron (with a 240px label budget instead of 200px, since it also carries the member count). Its tooltip lists the members with one-decimal shares (six, then "and n more").

Clicking the group — or pressing Enter/Space on its label, which is a focusable button — reveals the members **in place, without rescaling**: the scale is fixed from the fully folded graph, so every other bar and ribbon keeps its pixel size, each revealed node reserves room for its label, and the drawing grows below the container. The consumer decides what happens to the extra height; the recommended pattern is a fixed-height `Box` with `overflowY="auto"` around the wrapper. Revealed members carry the primary border at 64% opacity (`surface.border.primary.normal` with `opacity[800]`) so they read as one set, and clicking any of their labels folds the group again. Tooltips hang below the label they describe (above it near the bottom edge), so the label stays readable while hovering. Expanded state follows the Accordion API (`defaultExpandedGroupDepths` / `expandedGroupDepths` / `onExpandChange`), keyed by zero-based column depth like Accordion's numeric `expandedIndex` — a group exists for at most one column, so the depth identifies it without any internal identifier scheme, and a product can add its own "group again" control or reset on a data change. Depth is the column as drawn: the grouping transform shares the layout's rule (longest path from a root, leaves justified to the last column), so a group sits where its members would and two linked nodes never fold into one group. Keyboard focus follows a toggle — the topmost revealed member takes it on expand, the group's label on fold — and the focus ring is drawn for plain-text labels as well as chips. The chart owns that ring and switches the browser's outline off, so a mouse toggle never leaves one behind (Chrome paints its outline on focus moved by script even after a click). Palette colours follow the consumer's node order, so grouping never shifts the colour of a visible node.

```tsx
<Box height="346px" overflowY="auto">
  <ChartSankeyWrapper>
    <ChartSankey
      data={{ nodes, links }}
      labelUnit="txn"
      labelDensity="compact"
      showColorIndicator
      groupNodesBelow={2}
      formatGroupLabel={({ members }) => `Other methods (${members.length})`}
      onExpandChange={({ groupDepth, isExpanded }) =>
        track('Sankey Group Toggled', { groupDepth, isExpanded })
      }
    />
  </ChartSankeyWrapper>
</Box>
```

### 3.8\. Funnel Chart

<img src="./images/funnel-chart.png" alt="Funnel Chart Design"  height="400" width="600"/>

A funnel shows how many people (or payments, orders, sessions) reach each step of a sequence. It is a thin Blade wrapper over Recharts' own `FunnelChart` and `Funnel`, the same way `ChartBarWrapper` wraps Recharts' `BarChart`. The steps form one band that flows down (`orientation="vertical"`, the default) or to the right (`orientation="horizontal"`). A step's thickness is its count against the largest step, and it eases into the next step's. Each step is a step deeper of the funnel's colour, and shows its count in a chip, its share of the first step and its name. Hovering a step fades the others and shows the step's count in `ChartTooltip`.

#### Data shape

One row per step, in funnel order, the same row type `ChartBarWrapper` takes. `ChartFunnel`'s `dataKey` names the count and `nameKey` names the step.

```ts
type data = { [key: string]: string | number };

const steps = [
  { step: 'Carts abandoned', count: 34 },
  { step: 'Calls made', count: 19 },
  { step: 'Calls connected', count: 19 },
  { step: 'Ordered within 24 hours', count: 5 },
];
```

The wrapper keeps only the name and count of each row, and adds the share and the screen reader label, before passing them on. Recharts spreads every key of a row over the step it draws, so a row with keys like `x` or `height` would otherwise move the shapes.

| Case                                    | Drawn as                                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------- |
| Step smaller than the one before        | Band easing in to the next step's thickness                                     |
| Last step                               | Band at its own thickness, with rounded far corners                             |
| Tiny count                              | At least 4px thick, so it still shows                                           |
| 100% drop (count `0`)                   | No band; its name, count and `0%` still show                                    |
| Missing or non-numeric count            | Treated as `0`                                                                  |
| First step is `0`                       | Thickness against the largest step; no shares                                   |
| Every count `0`, or no data             | Nothing drawn                                                                   |
| Horizontal, a count wider than its step | Every count goes short (`48210` to `48K`); the exact count stays in the tooltip |
| Horizontal, a label still too wide      | The chip gives up its side padding, then the label is hidden                    |

#### `ChartFunnelWrapper` Props

| Prop          | Type                                                         | Required | Default      | Description                                                       |
| ------------- | ------------------------------------------------------------ | -------- | ------------ | ----------------------------------------------------------------- |
| `data`        | `{ [key: string]: string \| number \| null \| undefined }[]` | ✅       | —            | One row per step, in funnel order                                 |
| `children`    | `React.ReactNode`                                            | ✅       | —            | One `<ChartFunnel>`, plus an optional `<ChartTooltip>`            |
| `orientation` | `'vertical' \| 'horizontal'`                                 | ❌       | `'vertical'` | Which way the funnel flows: down, or to the right                 |
| `testID`      | `string`                                                     | ❌       | —            | `data-testid` for the wrapper element                             |
| `...BoxProps` | `BoxProps`                                                   | ❌       | —            | Blade Box layout props — use `height` / `width` to size the chart |

#### `ChartFunnel` Props

| Prop      | Type                          | Required | Default                                                                   | Description                                            |
| --------- | ----------------------------- | -------- | ------------------------------------------------------------------------- | ------------------------------------------------------ |
| `dataKey` | `string`                      | ✅       | —                                                                         | Key of the count in each row                           |
| `nameKey` | `string`                      | ❌       | `'name'`                                                                  | Key of the step name in each row                       |
| `color`   | `ChartsCategoricalColorToken` | ❌       | `'data.background.categorical.blue.intense'` (`blue.strong` in dark mode) | Colour of the funnel; each step is a step deeper of it |

Example —

```tsx
import { ChartFunnelWrapper, ChartFunnel, ChartTooltip } from '@razorpay/blade/components';

<Box height="300px">
  <ChartFunnelWrapper data={steps}>
    <ChartTooltip />
    <ChartFunnel dataKey="count" nameKey="step" />
  </ChartFunnelWrapper>
</Box>;
```

#### Why Recharts' `Funnel`

An earlier version drew a column funnel (solid reached part, hatched dropped part on a percentage axis) out of `Bar` with custom shape renderers and SVG hatch patterns. That was hand-built drawing Blade would have to maintain, so the funnel moved to Recharts' `FunnelChart` and `Funnel`. Those still handle the data, hover and tooltip. Since the chart redesign (#4183), Blade draws each step itself through `Funnel`'s `shape`, because Recharts' trapezoids can't ease between steps or flow to the right.

What that costs:

- **No percentage axis or drop-off layer.** The share of the first step is in the step labels, and the drop-off reads as the narrowing between steps.
- **No keyboard tooltip.** Recharts' `FunnelChart` only allows item tooltips, and its keyboard handling only drives axis tooltips. The chart takes focus, but arrow keys don't move a tooltip. This is a Recharts limit; Blade doesn't add a focus layer of its own. Each step still carries `role="img"` and an `aria-label` (step, share, count) through Recharts' own props, so screen readers can read the steps.
- **Raw counts in the tooltip.** `ChartTooltip` prints the value Recharts hands it, so there is no `formatValue`.

#### Alternate APIs

<details>
<summary>A column funnel built from `Bar` (the first version)</summary>

```tsx
<ChartFunnelWrapper data={steps}>
  <ChartXAxis dataKey="step" />
  <ChartYAxis />
  <ChartTooltip />
  <ChartFunnel dataKey="count" name="Reached" droppedName="Dropped" />
</ChartFunnelWrapper>
```

- Pros
  - Shares and drop-off read off an axis, like product analytics dashboards.
- Cons
  - Custom shape renderers and SVG hatching on top of Recharts: drawing Blade owns instead of Recharts.

</details>

#### Out of scope for now

- **`ChartLegend`.** A funnel has one series; the labels name every step.
- **React Native.** `ChartFunnelWrapper` throws on native for now.

### 3.9\. Axis and Grid Components

#### 3.9.1\. ReferenceLine Component

| Prop    | Type              | Required | Default     | Description                                           |
| ------- | ----------------- | -------- | ----------- | ----------------------------------------------------- |
| `label` | `string`          | ✅       | -           | Text label to display for the reference line          |
| `y`     | `number`          | ✅       | `undefined` | Y-axis value where the reference line should be drawn |
| `color` | `BladeColorToken` | ❌       | none        | Color token for the reference line                    |

> **Component Re-exports:** Components like ResponsiveContainer, CartesianGrid, XAxis, YAxis etc. will be styled and re-exported with minimal changes. For CartesianGrid , XAxis, YAxis we won't allow styling (i.e we won't be exposing props like stroke , strokeWidth , strokeDasharray, tick, tickLine and axisLine).

#### 3.9.2\. ReferenceBand Component (LineChart, BarChart)

`ChartReferenceBand` renders a shaded band between a per-point lower (min) and upper (max) bound, so a trend line or a bar can be compared against the range other series fall in.

> **Export scope:** the band renders in the two chart wrappers that have a band layer — `ChartLineWrapper` (`useReferenceBand`) and `ChartBarWrapper` (`useBarReferenceBand`). It is exported from the shared `CommonChartComponents` barrel only. Do **not** also re-export it from a chart module: `Charts/index.ts` star-exports every chart module plus `CommonChartComponents`, so a second export of the same name trips eslint `import/export` ("Multiple exports of name 'ChartReferenceBand'") even though TypeScript accepts it. Inside an `AreaChart` it still silently renders invisible bound lines with no visible band, so if it is ever scoped out of the shared barrel it must be re-exported from **both** `LineChart` and `BarChart` — and the shared barrel's export removed in the same change.

| Prop           | Type                                                       | Required | Default                | Description                                  |
| -------------- | ---------------------------------------------------------- | -------- | ---------------------- | -------------------------------------------- |
| `lowerDataKey` | `string`                                                   | ✅       | -                      | Data key for the lower (min) bound           |
| `upperDataKey` | `string`                                                   | ✅       | -                      | Data key for the upper (max) bound           |
| `name`         | `string`                                                   | ❌       | `'Reference band'`     | Legend label for the band                    |
| `color`        | `ChartsCategoricalColorToken \| ChartSequentialColorToken` | ❌       | faint categorical blue | Band fill color token                        |
| `showLegend`   | `boolean`                                                  | ❌       | `true`                 | Whether to show a legend swatch for the band |

> **Why not Recharts `ReferenceArea`?** `ReferenceArea` only draws a _fixed_ rectangle (constant `x1/x2/y1/y2`), whereas this band's bounds vary per data point. Recharts' `LineChart` also does not render `Area` children. So the band is drawn as a custom `<Customized>` SVG layer (web) / computed `<Path>` (native): the invisible bound lines let Recharts compute geometry and fold it into the y-domain, then `ChartLineWrapper` reads those curves and fills the region between them (`buildBandAreaPath`). This mirrors the existing null-bridge layer, which draws custom geometry the same way because Recharts v3 doesn't expose axis scales to `<Customized>`.

> **Look.** The band is a soft top-to-bottom fade in its colour (80% along the upper bound, 24% along the lower). It starts and ends on the first and last data points, so fading its ends to nothing would hide real ranges: over the outer half-gap at each end it only eases down to 32%. A line's own band defaults to the faintest step of the line's colour (`.faint`; `.intense` for gray, whose lighter steps are near white), like the chart-wide band's `blue.faint`; `rangeColor` overrides it. (The bar chart's band runs flat past its first and last bar to the plot edges, so it fades out completely over those made-up stretches.)

#### 3.9.3\. Per-line reference bands (range on `ChartLine`) — Industry SR

For the Industry SR use case (Optimizer), a chart can show **multiple trend lines, each with its own color-matched range band** (the industry min–max for that metric). Rather than N standalone `ChartReferenceBand`s, the range lives on `ChartLine` so the band auto-matches the line color and the tooltip pairs value+range:

| Prop (on `ChartLine`) | Type      | Default            | Description                                             |
| --------------------- | --------- | ------------------ | ------------------------------------------------------- |
| `rangeLowerDataKey`   | `string`  | -                  | Lower (min) bound key; band shows when this + upper set |
| `rangeUpperDataKey`   | `string`  | -                  | Upper (max) bound key                                   |
| `rangeName`           | `string`  | `'Industry range'` | Legend + tooltip label for this line's band             |
| `rangeColor`          | color tok | the line's color   | Band fill; defaults to the line's resolved color        |

- **Enable/disable range** = presence of `rangeLowerDataKey` + `rangeUpperDataKey` (the Figma `showReferenceBand` variant); **number of lines** = number of `<ChartLine>`s (1–5).
- The **tooltip** shows each series' value plus an "industry range" row (`low–high`).
- Each per-line band renders exactly like the standalone band (invisible bound lines → `<Customized>` fill), color-matched via `dataColorMapping`. See the _KitchenSink (Industry SR)_ story.

## 4\. Open Questions

- Color Handling

We will not support sequential colors for line charts. A limited, curated palette of theme colors will be available. A `color` prop will be available in the line configuration. If it is not provided, we will automatically assign a color from the predefined palette. [Rama Krushna Behera](mailto:rama.behera@razorpay.com) will confirm the final color palette.

- Tooltip

We might need to make custom tooltip. Like ChartsToolTip. Since the tooltip would be different then our blade's tooltip. (We are awaiting Designs on this.)

- BladeChartDots - Awaiting Designs on this.

- **Label Customization in case of Bar Chart:** How much control should users have over the `LabelList` component? Should we provide pre-styled variants (e.g., `position="top"`, `position="center"`) or allow developers to pass in their own custom label components? (We might not be doing Label in v1 - Awaiting Designs on this).

- **Donut Charts:**
  The design for the default "active" (hovered) donut slice and the standard customized label needs to be finalized.

## 5\. References

- [Recharts](https://recharts.org/)
- [Shadcn/ui](https://ui.shadcn.com/docs/components/chart)
- [Material UI](https://mui.com/material-ui/react-chart/)
