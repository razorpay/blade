---
'@razorpay/blade': minor
'@razorpay/blade-plugin': patch
'@razorpay/blade-mcp': patch
---

feat(GenUI, Charts): a new look for the web charts, and responsive GenUI charts

**Every web line, area, bar and donut chart changes look on upgrade.** There is no opt-out and no `version` prop. The native charts do not change. The changes:

- The Y labels sit in a narrow column: as wide as the widest label plus `spacing.3`, with no fixed gutter. A bar chart with `layout="vertical"` puts its category names in the same column, and cuts a name longer than 40% of the chart width with an ellipsis.
- No axis lines. A chart with a `ChartXAxis` or a `ChartYAxis` has a border by default: a line on each of the 4 sides of the plot, in the gridline colour and width. A chart with no axis, or only hidden axes, has no border, and its bottom gridline is the baseline.
- Gridlines are 0.5px (`border.width.thinner`).
- A category axis with no `interval` keeps at least `spacing.3` between two X labels. A line or area chart shows the labels that fit the width, each on one line. A bar chart shows each category name: on one line when all fit, else on up to 2 lines, with an ellipsis on a second line that is still too wide. A label breaks only at a space or after `-`, `_` or `/`, and splits inside a word only when it has none of these. The X axis is 2 lines high only when a label wraps. The full name shows in the tooltip and in an SVG title. Only when a bar is narrower than about 4 characters does a bar chart thin its labels. A number X axis thins its ticks to fit, and its end labels stay inside the chart.
- The app's own X label rules stay. With `interval` set, the chart does not thin the labels. When two of the app's labels meet, each label goes on up to 2 lines, and a blank label gives its room to its neighbours. A line that still does not fit ends with an ellipsis, and the full text sits in an SVG title. With no `interval`, it thins by the text `tickFormatter` writes, and never shows a label that `tickFormatter` leaves empty. No X label reaches past the left or the right edge of the chart: a bar label wider than its room starts or ends at its tick.
- `<ChartYAxis hide />` hides the Y labels with every `labelPosition`. The plot takes the full width, and the gridlines and the tooltip stay. Use it in place of a small `width`.
- New legend spacing: `spacing.5` between the legend and the chart, `spacing.4` between two items, `spacing.3` between two rows. A line chart shows a line swatch in the legend, in the line's `strokeStyle`.
- The donut ring fits its box, at most the `radius` size. The ring and the legend are one group, centred in the box.
- `ChartTooltip` now shows what its `formatter` and `labelFormatter` props return. It accepted both before but showed the raw value and label.
- No chart margin: `spacing.3` between the plot and the X labels, and no space under the X labels unless the X axis has a `label`. The plot height is the same with and without a border.

**New props, web only.** The native charts ignore the display props and `valueFormat`, and log a warning in development when one is set.

- `valueFormat: { type: 'currency' | 'count' | 'percent' }` on the four wrappers: en-IN compact ticks on the Y axis and on a number X axis, and full values in the tooltip. `currency` is INR, the only currency. For another currency, use the axis `tickFormatter` and the tooltip `formatter`. `count` gives whole ticks on the value axis when every plotted value is a whole number, unless the axis sets its own `allowDecimals`. Data with a fraction keeps decimal ticks.
- `ChartCartesianGrid`: `showBorder` (a line on each of the 4 sides of the plot, in the gridline colour and width; default on for a chart with an axis, else off; a set value always wins; `<ChartCartesianGrid showBorder={false} horizontal={false} />` gives no border and no gridlines) and `lineWidth` (`thin`, `thinner`; default `thinner`).
- `ChartYAxis`: `labelPosition` (`left`, `right`, `overlap`; default `left`). `overlap` with `showBorder` set to true shows as `left`. `overlap` with no `showBorder` stays inside the plot, and the chart has no border. A bar chart shows `overlap` as `left`: the bars would hide the labels, so `overlap` is for line and area charts.
- `ChartLegend`: `placement` (`top`, `bottom`; on a donut also `left` and `right`; default `bottom`) and `gap` (`spacing.3` to `spacing.8`; default `spacing.5`). A `ChartLegend` child shows the legend, as before. With none, the chart has no legend.

A Blade prop wins over the recharts prop it sets: `placement` over `verticalAlign`, `lineWidth` over `strokeWidth`, `labelPosition` over `orientation` and `mirror`. When both are set on one component, a warning shows in development.

The dash of a `dashed` or `dotted` `ChartLine` comes from the new `border.style` theme token.

`ChartAreaWrapper` now uses Blade's own `useId`, so area charts draw on React 17 hosts. Only the gradient ids change.

**GenUI.** The `CHART`:

- takes its height from its width: `clamp(200px, width / 1.6, 350px)`. `tiny` stays 100px.
- labels a date axis on a calendar step that fits the width, as "1 Oct". Blade keeps the end labels inside the chart, so the X axis has no padding of its own. A category axis shows the labels that fit.
- passes INR amounts, counts and percents to Blade's `valueFormat`: ticks in lakh and crore (₹1.5L, 1.5K), whole ticks for counts of whole numbers, and full values in the tooltip (₹1,23,450.00, 1,23,450, 12.5%). GenUI writes `string`, a `suffix` and another currency itself, the other currency through i18nify. A date heading in the tooltip reads "4 Oct".
- has no border in a box of 640px or less and a border above, unless the node sets `showBorder`. The node can set `yLabelPosition`: `left` (the default), `right` or `overlap`. `outside` is a GenUI-only alias for old nodes: it is `right`.
- adds a `ChartLegend` for 2 or more series or pie slices, and none for one, unless the node sets `showLegend`. A donut takes the `small` radius under 440px.
- takes Blade's format names in `valueFormatter.type`: `currency`, `count`, `percent`, and GenUI's `string`. The older names still work as aliases: `number` is `count`, `percentage` is `percent`.
- shows a pie of more than 4 slices, or in a box under 300px, as a list of bars, scaled to the total, in categorical blue.
- shows the title and one line for a finished chart with no rows. While the answer streams, it keeps the skeleton.
