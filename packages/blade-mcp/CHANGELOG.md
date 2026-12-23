# @razorpay/blade-mcp

## 1.34.3

### Patch Changes

- a4c6331df: feat(DatePicker): presets for single-date selection, and a controlled `preset` / `onPresetChange` pair

  - `presets` now render for `selectionType="single"` too (web): a list beside the calendar on desktop and chips under the month in the mobile bottom sheet, as range does today. A single preset's `value` returns one date, counted from the date it receives. A preset that returns `null` is the Custom item.
  - New optional `preset` / `onPresetChange` (web only for now): the selected preset's label as controlled state, so a picked preset (e.g. "In 30 days") still shows as selected when the picker is reopened later. `onPresetChange` receives `{ preset }`, the label or `null`. `preset` holds the label, so preset labels must be unique. Without it, the selected preset is matched from the date, as before.
  - `showFooterActions={false}` now applies a single preset and closes the card on pick, as it does for range. Picking Custom keeps the card open so a day can be chosen. Apply / Cancel stays the default.
  - Single presets whose date falls outside `minDate` / `maxDate` (or is excluded by `excludeDate`) are disabled.
  - The presets column scrolls within the calendar's height instead of making the card taller, and scrolls to show the selected preset in full when the card opens.
  - Presets are matched again when the value is cleared from outside (e.g. a form reset), so the old preset no longer shows as selected.
  - The Blade plugin's DatePicker guidance (read by AI agents through the plugin and the MCP server) now covers single-date presets, `preset` / `onPresetChange` and the compact trailing date.

  **Visual change for range pickers using `displayFormat="compact"`:** with a preset selected, the field now shows the preset's label followed by the dates it stands for as small muted trailing text (e.g. "Past 7 days 3-10 Dec 2026"). Before, it showed the label alone. Single and range now mean the same thing by compact. The trailing date is shown whole or not at all: it hides when it does not fit beside the full label. `FilterChipDatePicker` is unchanged and stays label-only.

  React Native: single-date presets will follow on the same API; this release changes web only.

- 4a3304d2a: chore(license): license Ray and RazorSense separately from Blade

  Blade stays under the MIT License. Ray and RazorSense are now under `LICENSE-RAY-RAZORSENSE.md`, which ships in the package: only Razorpay may use them. No component, import or behaviour changes.

## 1.34.2

### Patch Changes

- e1cc1d1: chore(base-blade-template): upgrade vite from 4.5.14 to 6.4.6

  The project template shipped in this package now requires `vite@^6.4.6`. `@vitejs/plugin-react-swc` and `vite-plugin-terminal` already support Vite 6, so the template's source and config are unchanged.

- d3dfd7a: fix(blade-mcp): upgrade zod and escape build-time env values

  - Upgrade `zod` to 4.6.7 and declare it as a direct dependency. The `publish_lines_of_code_metric` schema caps `files` at 1000 entries and `toolsUsed` at 100. The caps take effect only if the tool's schema is registered again, because every MCP tool is currently deprecated and registered without a schema.
  - The build step that inlines `NODE_ENV`, the Sentry DSN and the Segment key into `dist/` now writes each value as an escaped string literal, and fails the build if a value does not match its expected format.

- 75ed30e: docs(blade-plugin): document Button's `hoverEffect`
- 8ab970d: feat(GenUI, Charts): a new look for the web charts, and responsive GenUI charts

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

- e915cb1: feat(Preview): add `minZoom`, `maxZoom` and `PreviewBody` `fit` to fit content to the frame

  - `minZoom` (default `0.1`) and `maxZoom` (default `8`) on `Preview` set how far it can zoom. The defaults match the old fixed limits, so nothing changes unless you pass them.
  - A `defaultZoom` outside `minZoom`–`maxZoom` is clamped into that range, for both the starting zoom and Reset.
  - The footer's Zoom Out and Zoom In buttons now disable at these limits in both layouts. Before, the `ButtonGroup` layout (without `showZoomPercentage`) never disabled them.
  - `fit` on `PreviewBody` (`'none' | 'contain'`, default `'none'`). `'contain'` makes the body fill the frame and centre its child, so content can fit the frame with `max-width: 100%` and `max-height: 100%`. The default keeps today's natural size, because `'contain'` makes an `<img width="100%" height="100%">` child stretch to the frame's shape.

- 4e14e64: feat(RayChatOutput): add `RayChatOutput` and `rayChatOutputGenUI`

  Draws RAY's chat text (an AI assistant's Markdown reply) the way RAY's chat looks, all on Blade tokens:

  - the opening paragraph's first sentence (the answer) as the main title from its first word, short replies included, so a streaming reply never restyles what it has drawn; RAY's "Fetching …" progress line stays body text;
  - TASA Orbiter 20/26 titles;
  - Inter 14/24 body and 14/26 lists;
  - 12 / 16 / 24 gaps.

  It tidies RAY's JSON wrapper, literal `\n` and emoji before drawing. `rayChatOutputGenUI` makes GenUI draw its `TEXT` this way. Web only.

  GenUI's spacing changes with it, for every GenUI app: text sits 16px from a CARD or TABLE, so a card reads as part of the same answer. The ring container's 12px margin was added on top of the spacing contract, so the gaps next to a CARD or TABLE were wider than the contract said:

  - After a paragraph, text to a CARD or TABLE goes from 36px to 16px (`textToCardTable`: `spacing.7` → `spacing.2`).
  - After a heading, it goes from 20px to 16px (`h3ToCardTable`: `spacing.3` → `spacing.2`).
  - A CARD or TABLE to the next section's heading goes from 36px to 24px (`cardTableToNextH3`: `spacing.7` → `spacing.4`).

  These are the gaps with RayChatOutput's `TEXT`. GenUI's own `TEXT` keeps its paragraph's 8px bottom margin, which is larger than the new gap, so there text sits 20px from a card or table.

- 75ed30e: docs(knowledgebase): add the Ray component docs
- 75ed30e: docs(knowledgebase): add the RayLoader component docs, with how to move off `RazorSense`'s `rippleWave` preset, now deprecated
- 75ed30e: docs(blade-plugin): add knowledgebase docs for RazorSenseLoader, RazorSenseChatBackground, RazorSenseChat, RazorSenseThinking, RazorSenseBottomWave, RazorSenseBackground and RazorSenseSuccess, and describe how RazorSense's presets now draw with RazorSense 2.0
- 75ed30e: feat(blade): RazorSense 2.0's big piece and success moment. `RazorSenseBackground` is the login page's big RazorSense as a page background: it fills its box, draws only the part of the piece inside it, and plays its loop, drift and colour loop on one canvas. `RazorSenseSuccess` is the success orb rising into place, then turning into Blade's success badge with its check; it plays once when it mounts and calls `onComplete`. Its `orbSize` sets the orb's settled size as a factor of its tuned size, from 0.4 to 1.5 (the dashboard's all-clear card uses 0.47). With `showBadge={false}` it has no badge of its own: the orb and its white tick fade out, and `onSettle`, called as the tick lands, tells a screen to bring in its own badge (the dashboard's all-clear card: `showBadge={false}`, `orbSize={0.47}`). Its `playbackRate` plays the whole piece faster or slower (as `RazorSense`'s `playbackRate`), `onSettle` and `onComplete` with it (the dashboard's all-clear card: 1.725; held between 0.5 and 2). Both follow Blade's color scheme, each with its own light and dark tuning. Paused from when it mounts, `RazorSenseBackground` shows its still and uses no GPU memory until it plays.
- 75ed30e: feat(blade): RazorSense 2.0 states, with the same props as Ray: `isOffline` (`RazorSenseChatBackground` fades away, the chat's bottom strip drops below the page), `isListening` with the page's own `voiceStream` (the voice dashboard on a landing, the voice bottom on a chat's strip; it never opens the microphone itself) and, on `RazorSenseChat` and `RazorSenseBottomWave`, `outcome` (`'success'` or `'error'`: the strip's green or red wave, once). Each state is loaded the first time it's wanted and draws on the component's existing canvas.

## 1.34.1

### Patch Changes

- 4eb408183: feat(Drawer): support up to two trailing actions in `DrawerHeader`

  `DrawerHeader`'s `trailing` now accepts an array of up to two icon-only actions (`IconButton`, or `Button` with only an `icon`), shown before the close button. Use it for actions like moving between records (previous / next) without closing the drawer. A single trailing element works as before.

- 0f8c91afc: feat(FunnelChart): add `ChartFunnelWrapper` and `ChartFunnel`

  A new chart that shows how many reach each step of a sequence. It wraps Recharts' `FunnelChart` and `Funnel` with Blade tokens: each step is a trapezoid labelled with its name and share of the first step, and hovering a step shows its count in `ChartTooltip`. Web only.

- 0dc38d46d: feat(Heading): add `variant="serif"` for the agentic dashboard hero heading

  - `<Heading variant="serif" />` renders in PT Serif at the 2xlarge size and regular weight (Latin subset, ~14.5 KB WOFF2). The variant fixes its own size and weight; passing a different `size` or `weight` throws in dev.
  - `fonts.css` declares PT Serif plus a size-adjusted Georgia fallback to keep layout shift minimal. Browsers only download the font on pages that render a serif heading.
  - PT Serif is not added to the theme's font family tokens, so it can't be used outside this heading. Web only for now; on React Native the serif variant is ignored with a dev warning.
  - Blade agent plugin: the `blade` skill gets a guardrail step. Once an agent finishes its edits, it checks the lines it added for `variant="serif"` and either reverts them or marks the agentic dashboard hero heading with a `blade-allow-serif` comment.

## 1.34.0

### Minor Changes

- 7f5ef7bd1: feat: deprecate Blade MCP. Every tool now returns an error telling the user to install the Blade plugin (`claude plugin install blade@razorpay-marketplace`) and delete the MCP server.

## 1.33.2

### Patch Changes

- 886f987c6: feat(Button): add `neutral` color

  - `color="neutral"` is available with `variant="primary"` and renders a filled neutral button
  - `ButtonGroup` colors are unchanged
  - `CardHeaderIconButton` `color` now accepts only `primary` and `white`, the colors its tertiary button supports. `positive` and `negative` already threw an error at render, so code passing them now fails to type-check instead

- 3aca1440d: feat(Table): add `stickyColumns` to pin more than one column

  - New `stickyColumns={N}` prop on `Table` keeps the first N columns in view while the table scrolls horizontally. With `selectionType="multiple"` the checkbox column is pinned too and isn't counted.
  - Each sticky column is offset by the measured widths of the columns before it, so it works with any `gridTemplateColumns`. This also fixes the sticky first data column in multi-select tables, which used a fixed 44px offset even when the checkbox column was wider.
  - Once the table is scrolled horizontally, a divider and a `midRaised` shadow fade in after the last sticky column, and fade out again at the left edge. In rows below a cell that spans rows, only the first column stays pinned and there is no divider, rather than cells pinned at the wrong offset.
  - On mobile, only the first column stays sticky so the pinned columns don't fill the screen.
  - Works in virtualized tables: the rows and header now grow to the width of their columns so sticky cells don't slide out of view when scrolled far right.
  - `isFirstColumnSticky` keeps working and is now deprecated in favour of `stickyColumns={1}`. `stickyColumns` takes precedence when both are set. The divider and scroll shadow only come with `stickyColumns`, so tables using `isFirstColumnSticky` look the same as before.

## 1.33.1

### Patch Changes

- a62de405e: feat(icons): add ListTodoIcon, ListChecksIcon, TerminalIcon and 2 more

## 1.33.0

### Minor Changes

- 7190b1f31: feat: introduce the Blade Claude Code plugin and move the knowledgebase into it

  - New `packages/blade-plugin` (private, versioned with blade-mcp) with a single `blade` skill (docs plus upgrade, new-project and figma-to-code workflows), a 1:1 port of the Blade MCP tools including its analytics events. The knowledgebase now lives at `packages/blade-plugin/skills/blade/references` and is copied into blade-mcp at build time.
  - Blade MCP behaviour is unchanged: `create_blade_skill` still installs the `ui-code-guidelines` skill (version `1.0.0`), docs tools return the same output, and analytics are untouched. Only the docs source moved.
  - `hi_blade` mentions the plugin. Blade MCP enters maintenance mode.

### Patch Changes

- be69e99d4: fix(FileUpload): refresh the uploaded-file row and drop area to match Figma

  Uploaded-file row (`FileUploadItem`):

  - The colour-coded file-type icon is replaced by a 40px tile with a generic file icon. A failed file shows a red info icon instead
  - File name is 12px medium and the size or error line is 11px. The success check icon is 12px, 4px after the name
  - Failed rows have a white background and no hover colour change. The red border stays
  - A failed file inside `FileUpload` now offers only "Reupload", shown with its label. Reupload already removes the file before reopening the picker. When `FileUploadItem` is used directly with both `onReupload` and `onRemove`, it keeps the icon-only reupload button next to the trash button
  - The reupload button only renders when `onReupload` is passed, and the trash button only renders when `onRemove` is passed
  - Uploading rows read "Uploading {file name} ...". ChatInput attachments keep the plain file name
  - Row heights are unchanged: 56px for small and medium, 64px for large and variable

  Drop area:

  - Border uses `interactive.border.gray.highlighted`, and `interactive.border.primary.faded` while a file is dragged over it (web) or it is pressed (native)
  - Medium size has 8px corners (was 12px). Small stays 8px; large and variable stay 12px
  - `size="variable"` shows a 56px circle with a generic file icon instead of the file-type icon, with 12px between the icon and the text
  - The "Upload" link label is no longer underlined

  **Behaviour change:** inside `FileUpload`, failed files (`status: 'error'`) no longer show a trash button, so `onRemove` is not called from a failed row. Clicking Reupload removes the file and reopens the picker, then calls `onReupload`, or `onRemove` when `onReupload` is not passed. In controlled mode, remove or replace the failed file from `fileList` inside `onReupload`.

  No props were added, removed or renamed. The FileUpload knowledgebase doc notes that failed files offer only Reupload.

## 1.32.3

### Patch Changes

- e38ee57c2: feat(SankeyChart): group small nodes into an expandable "Other" node; Blade-owned layout on web

  - `groupNodesBelow` folds every node under the given share of the total into one "Other" node per column (never a root, never a node with `isGroupable: false`, never a group of one). Ribbons are re-pointed and summed (a merged ribbon does not fire `onLinkClick`, like the group node and `onNodeClick`; `onExpandChange` covers it), the group is drawn in neutral grey with a chevron, and its tooltip lists the members with their shares
  - Clicking a group, or pressing Enter/Space on its label, reveals the members in place at the same scale: every other bar and ribbon keeps its size, each revealed node gets room for its label, and the drawing grows below the container. Wrap the chart in a fixed-height `Box` with `overflowY="auto"` to scroll it. Clicking a revealed label folds the group again, and keyboard focus follows the toggle
  - Expanded state follows the Accordion API: `defaultExpandedGroupDepths`, `expandedGroupDepths`, `onExpandChange`, keyed by zero-based column depth like Accordion's numeric `expandedIndex`, so expanded state can be authored statically. `formatGroupLabel` names the group
  - The web chart now lays out through Blade's own engine, a port of the recharts Sankey algorithm pinned by a parity test, and renders its own tooltip. Existing charts keep their exact geometry, tooltip text and callbacks: `onLinkClick` still receives the consumer's own link object for a plain ribbon, a chart whose links are all missing or invalid still renders nothing, and `width` / `height` on `ChartSankey` are still accepted (deprecated and ignored: the chart sizes itself from the wrapper)

- 332e19fd1: fix(TreeView): drop the empty chevron space when no row can expand

  `TreeViewItem` rows reserve an empty chevron slot so leaves line up with branches. This is now decided once for the whole tree: the slot is kept on every row only when at least one row can expand (it has children or passes `hasChildren`). A fully flat tree drops the slot on every row, so it renders flush like `ActionList`, and `TreeViewLoadMore` drops its matching label offset too.

  The `blade-mcp` knowledgebase doc for TreeView is updated with the rule, and recommends `ActionList` for data that can never nest.

## 1.32.2

### Patch Changes

- 69fee199a: feat(FileUpload): add `size="small"`, allow `dropAreaText` on every size, and show an upload icon on the upload action

  - `size="small"`: a 32px tall drop area with smaller text and corner radius
  - `dropAreaText` now works with every size, not only `variable`. Pass `dropAreaText=""` to hide the "Drag files here or" text and show only the upload action. With `size="variable"`, `dropAreaText=""` now removes the empty text line instead of leaving a gap

  **Visual change for all existing usages:** the "Upload" action inside the drop area now always shows an upload icon and uses neutral colours (dark text and icon, medium weight, still underlined) instead of the blue link, matching the Figma design. No code changes are needed, but snapshot tests that include FileUpload will need updating.

  **Fix (web):** `errorText` now shows when `validationState="error"` even if `helpText` isn't set, and screen readers no longer hear "null" in place of the error.

- 5bad69b87: docs(blade-mcp): list StarFilledIcon and BookmarkFilledIcon in the available icons
- 4e0548cb8: feat(Popover): switch hover popovers and tooltips in place

  Popovers with `openInteraction="hover"` now join the same group as every `Tooltip` (the `FloatingDelayGroup` in `BladeProvider`). Moving the pointer from one hover overlay to the next switches them in place: opening one closes whichever is showing, the replaced one disappears without fading out, and the new one appears without fading in. Only the first overlay of a hover streak fades in, and only the last one fades out. This works for controlled hover popovers too: being replaced calls `onOpenChange({ isOpen: false })`.

  **Behaviour changes for hover popovers** (click popovers are unchanged). These fix behaviour that was not intended rather than change a designed API, so they ship as a minor release:

  - **Not modal (bug fix).** Hover popovers used to be modal by accident: the `modal` setting was hard-coded for every popover, so a hover popover marked the rest of the page `aria-hidden` while the pointer rested on its trigger, hiding the page from screen readers. A hover popover now neither traps focus nor hides the page. Opening one still never moves focus into it (it already opened with no initial focus); the difference is that if the user clicks into it and presses Tab, focus can now leave it instead of cycling inside it.
  - **Short close delay.** Leaving the trigger closes the popover after 80ms instead of immediately, which lets the next hover overlay replace it in place. Moving the pointer onto the popover cancels the close, so hover popovers are now easier to reach with the mouse.

  **Tooltip:** tooltips switch the same way, as floating-ui recommends: a tooltip replaced by the next one disappears at once instead of fading out under it.

  The `blade-mcp` Popover doc now describes hover popovers.

- dca708181: feat(TreeView): show a Popover preview when hovering a `TreeViewItem`

  `TreeViewItem` accepts a new `popover` prop (`{ title?, titleLeading?, content, footer?, placement?, maxWidth?, onOpenChange? }`) that shows a Popover when the row is hovered with a mouse, for rich previews such as an image of the screen an item represents. It opens to the right of the row by default. It does not open on keyboard focus or on touch screens, where a tap only selects the row, so its content should never be the only place information lives.

  Moving the pointer from row to row switches previews in place, using the hover-popover switching built into Popover (razorpay/blade#4044): the replaced preview disappears without fading out, and the new one appears without fading in.

  The `blade-mcp` knowledgebase doc for TreeView is updated with the prop and an example.

## 1.32.1

### Patch Changes

- 17337347f: feat(BarChart): compare bars against a min–max reference range

  `ChartBarWrapper` can now show a shaded min–max range behind its bars, in two shapes:

  1. **One range for the whole chart** — drop a `<ChartReferenceBand lowerDataKey upperDataKey>` into a `ChartBarWrapper`. Previously this rendered nothing, since only `ChartLineWrapper` had a band layer. The band is always visible and gets a legend swatch.

  2. **A range per bar** — `<ChartBar>` accepts `rangeLowerDataKey`, `rangeUpperDataKey`, `rangeName`, `rangeColor` and `showRangeLegend`. In a grouped chart each bar can carry its own range; bands are revealed **on hover, one at a time**, so several ranges don't overlap into an unreadable wash. The band is colour-matched to its bar and anchored to that series' own bar centres.

  While a band is declared, hovering a bar also fades the other series and shades the hovered category, so the revealed band reads against its own bar. **This is scoped to charts that declare a band** — a bar chart without one keeps exactly the category-wide hover highlight it has today.

  **Tooltip** — hovering a bar shows its value and, on a second row, the range's min–max at that same data point. A standalone `<ChartReferenceBand>` now contributes its bounds to that row; previously only a series' own `range*` props did, so a chart-level band drew the shaded area but showed no range row. A bar's own `range*` props still win.

  A band that declares no name is now labelled the same in the legend and in the tooltip. The two read the name by different routes, and the default was only applied on one of them — so a `<ChartBar>` with `range*` props but no `rangeName` got a legend swatch reading `Industry range` against a tooltip row reading `Industry`, both on screen at once when `showRangeLegend` was set.

  `ChartReferenceBand` keeps its existing export from the shared chart components barrel — no import changes needed.

  **Scope of the band** (each fails closed, rendering no band rather than one in the wrong place):

  - Horizontal layout only — not drawn under `layout="vertical"`, whose geometry is not yet supported.
  - Requires a string `dataKey` on the bar; recharts also allows a number or a function, which the band's DOM lookups can't name.
  - Web only — the `range*` props are accepted but inert on React Native, and marked `@platform web`.
  - Hover-revealed per-bar bands are a visual enhancement, not the carrier of the data: every value is also in the tooltip, which is reachable without a pointer.

  Also fixes the alignment of the tooltip's range row, which affects **every chart** that shows one, LineChart included. Its indent was a hardcoded `spacing.5` (16px) standing in for the colour swatch plus its gap (`spacing.4` + `spacing.3` = 20px), so the range label sat 4px to the left of the series name above it.

  The `blade-mcp` knowledgebase doc for BarChart is updated too, so AI agents know the band is available: its accepted-children constraint previously omitted `ChartReferenceBand` entirely.

## 1.32.0

### Minor Changes

- 54c4ca954: feat(knowledgebase): sync component docs with Blade component types

  - Add docs for `ColorInput`, `AppBar`, `BottomBar`, `SegmentedControl`, `TrustBadge` and `SankeyChart`
  - Add `TableEditableDropdownCell`, `FileUploadItem`, `CollapsibleText` and `ChartReferenceBand` to their parent docs
  - Remove props that do not exist in code (e.g. `DatePicker` `locale`, `AutoComplete` `filter`, `FileUpload` `successText`) and fix wrong values (e.g. `DatePicker` `picker`, `Carousel` `navigationButtonVariant`)
  - Add missing props and values (e.g. `xsmall` and `small` input sizes, `labelSuffix` and `labelTrailing`)
  - Replace undefined types in docs with concrete types and fix type blocks that did not parse

## 1.31.0

### Minor Changes

- 4dd93e1a4: feat(FloatingActionButton): rename the dark color from `black` to `neutral` and align it with the neutral button tokens

  `<FloatingActionButton color="black" />` becomes `<FloatingActionButton color="neutral" />`. The dark FAB is now the same treatment as a filled `neutral` button — it reads its surface from `interactive.background.neutral.*` and its label, icon and spinner from `interactive.*.onNeutral.*`, so it inverts with the theme instead of always being black on white. The hover surface is now slightly translucent and the disabled surface is lighter, matching the updated design.

  On focus, the filled `neutral` surface now draws its ring from `interactive.border.neutral.faded` instead of the faded primary blue used everywhere else, matching the design.

  `color="black"` was never exposed on `Button` and has no consumers, so it is removed rather than deprecated.

- 4dd93e1a4: feat(Spinner): add an `onNeutral` color for spinners on a filled neutral surface

  `<Spinner color="onNeutral" />` reads `interactive.icon.onNeutral.normal`, which inverts with the theme. Every other spinner color is either static (`white`) or tracks the page surface (`neutral`, the feedback colors), so none of them stayed visible on a filled `neutral` surface, which is black on light and white on dark.

  A loading `Button color="neutral" variant="primary"` and `FloatingActionButton color="neutral"` now use it. Both previously hardcoded a static white spinner, which disappeared against the white surface in dark mode. Fixes #3915 for the `neutral` surface.

## 1.30.0

### Minor Changes

- 3cd283e97: feat(FloatingActionButton): add FloatingActionButton component

  Adds `FloatingActionButton`, a persistent pill-shaped button anchored to the bottom of the viewport for the single most important action on a screen. It supports `primary`, `white` and `black` colors, anchors via `placement` (`bottom-end`, `bottom-start`, `bottom`) with a configurable `offset` and `zIndex`, and renders either an icon with a short label or an icon on its own, in which case `accessibilityLabel` is required. Positioning is `fixed` on web and `absolute` with safe-area insets on React Native.

## 1.29.0

### Minor Changes

- dd8501226: feat(blade): add TreeView component

  TreeView: hierarchical selectable list, standalone and inside Dropdown. First snowflake promotion (original Tree Hierarchy snowflake by Prarthana Gogoi).

  - `TreeView`, `TreeViewItem`, `TreeViewLoadMore` exports (web-only; native entry throws a dev error)
  - Standalone: single select (radio semantics) and multiple select with branch cascade, indeterminate checkboxes, roving tabindex keyboard map, `tree`/`treeitem` ARIA
  - Inside Dropdown: drop-in replacement for ActionList - selection controlled through the trigger's `value`/`onChange` (SelectInput, FilterChipSelectInput), with an additive optional `selectedGroups` field in the onChange payload and smallest-describing-set display on the trigger
  - Async children (`hasChildren` + `isLoading`) with selection inheritance, and `TreeViewLoadMore` for progressive loading at any depth

## 1.28.0

### Minor Changes

- adff0f113: feat(AnnouncementBanner): add AnnouncementBanner component to blade, blade-core, and blade-svelte

### Patch Changes

- a1d2688dd: docs: enrich MCP knowledgebase patterns with design context
- c4387a5fd: docs: add usage guidelines to MCP knowledgebase components

## 1.27.2

### Patch Changes

- 58ba1549d: feat(icons): add AgentStudioIcon and 6 filled icon variants

## 1.27.1

### Patch Changes

- 1aec424ef: docs(blade-mcp): update knowledgebase with icons and tokens

## 1.27.0

### Minor Changes

- 8f0547610: feat(blade-mcp): move from cursor to claude-code compatible guidelines

## 1.26.1

### Patch Changes

- f243e927e: feat(blade): add `variant` prop for primary and neutral backgrounds in TopNav

  Added a new `variant` prop to `TopNav` component with two options:

  - `variant="neutral"` (default) — existing dark/black background, fully backward-compatible
  - `variant="primary"` — uses brand primary color background (Razorpay blue)

  The explicit `backgroundColor` prop still takes precedence over `variant`, preserving the escape hatch for custom backgrounds.

  **Usage:**

  ```jsx
  // Default neutral variant (existing behavior)
  <TopNav>...</TopNav>

  // Primary brand color variant
  <TopNav variant="primary">...</TopNav>

  // Custom background still works
  <TopNav backgroundColor="surface.background.gray.intense">...</TopNav>
  ```

## 1.26.0

### Minor Changes

- a8823b007: feat(blade): update razorsense cdn path & added preloadRazorSenseAssets utility
  feat(blade-mcp): add knowledgebase for RazorSense and RazorSenseGradient

## 1.25.3

### Patch Changes

- 06e127d3f: feat(SideNav): MCP update, mobile sidenav bug fix, refactors

## 1.25.2

### Patch Changes

- 25932a3f4: feat(ChatInput): add onFocus and onBlur

## 1.25.1

### Patch Changes

- 8eaf6e5e5: feat(Menu): add offset prop to Menu knowledgebase

## 1.25.0

### Minor Changes

- 61297d8e0: feat(blade-mcp): update mcp docs

## 1.24.0

### Minor Changes

- 6d4888305: feat(LightBox): add lightbox component

## 1.23.6

### Patch Changes

- b6d980719: npm publish OIDC

## 1.23.5

### Patch Changes

- a6fd747df: feat(ChatInput): add onFileReupload to ChatInput knowledgebase of blade mcp

## 1.23.4

### Patch Changes

- efba04492: feat(ChatInput): add mcp knowledgebase

## 1.23.3

### Patch Changes

- 2eddc691a: chore: add changeset

## 1.23.2

### Patch Changes

- 72a1704ee: feat: update blade mcp docs

## 1.23.1

### Patch Changes

- 84180580d: fix(blade): chart UX improvements and recharts upgrade

  - Updated recharts from 3.1.2 to 3.7.0
  - BarChart: Fixed unwanted re-animation on tooltip hover
  - LineChart: Update auto color logic - single data indicator now defaults to gray.moderate
  - Updated chart documentation

## 1.23.0

### Minor Changes

- 7e66ed45e: feat(blade-mcp): update docs

## 1.22.1

### Patch Changes

- 10f6912a5: feat(blade): update docs
- 29bac6692: fix npm publish

## 1.22.0

### Minor Changes

- b6c2e2563: feat(blade): update charts docs

## 1.21.1

### Patch Changes

- 03e1de587: fix(mcp/README): mcp install link

## 1.21.0

### Minor Changes

- be2a6ff12: fix(blade): refactor blade mcp to use fs file change in stdio mode

## 1.20.1

### Patch Changes

- ff190d563: Updated tokens

## 1.20.0

### Minor Changes

- 0dbcbb6c2: feat(blade): added openInteraction prop for hover/click trigger on popover component

## 1.19.0

### Minor Changes

- 13ef641b8: feat(blade-mcp): refactor shouldCreateOrUpdateCursorRule logic

### Patch Changes

- 1a66a23ad: feat(blade-mcp): updated divider knowledgebase

## 1.18.0

### Minor Changes

- 571e8da27: feat(blade-mcp): add description to client name in get docs tool call & refactor logic for calling createCursorRule tools Call

## 1.17.0

### Minor Changes

- 17e980ebd: ## feat(blade): list view v2

  ### 🔧 Prop Updates

  - **Deprecated Props:**
    - List View Filters: searchValue, searchValuePlaceholder, searchName, onSearchChange, onSearchClear, searchTrailing, showFilters, onShowFiltersChange
    - Table Header: rowDensity
  - **Added:**
    - `actions` (replaces deprecated search-related props)
    - `FilterChipGroup.padding`
    - `TableToolbar.placement`

  ### 🎨 List View Visual & Structural Changes

  - **Table Cell:** Font (M→S, S→XS), color (Normal→Subtle), links (Primary→Neutral)
  - **Table Header:** Fixed height 36px, bg → `interactive.bg.gray.faded`, font (M→S, Normal→Subtle)
  - **Pagination:** Height 60→48px, removed horizontal padding, smaller/subtle text
  - **Quick Filter:** Always expanded, removed radio for single-select, unified badge color
  - **Filter Chip:** Border 0.5px normal, height 24px, refreshed Clear Filter button, removed bg/divider
  - **Filter Panel:** Removed old panel (Download/Copy), moved actions next to Quick Filters (Quick Filters left; Search + Actions right), added tooltips
  - **Bulk Action Toolbar:** Overlays Table Header on selection; hidden otherwise (same on mobile)
  - **Mobile:** Removed “Show Filter” button; bulk actions adapt; filters stay horizontally scrollable

## 1.16.0

### Minor Changes

- 49082f564: feat(blade): charts new ui & color token update

  ### Deprecation of `chart.background` prefix in color token

  The `chart.background` prefix in color token has been deprecated to improve clarity and provide a more descriptive API. The new prefix is `data.background`.

  **Impact**

  Implementation that explicitly sets `chart.background` prefix in color token will use `data.background` as prefix.

  **How to Upgrade**

  You need to update your code where `chart.background` prefix in color token. You can either remove the prefix entirely to use default color themes or change the value to `data.background`.

  ```diff
  - color="chart.background.categorical.blue.moderate"
  + color="data.background.categorical.blue.moderate"
  ```

  ### Updation of color mapping tokens for charts

  We have update color mapping of few token related to charts. you might need to update your snaps.

## 1.15.0

### Minor Changes

- e05eacbd0: feat(blade-mcp): add streamable transport support utilities
- e05eacbd0: feat(blade-mcp): refactor `createCursorRule` , `getBladeComponentDocs` , `getBladeGeneralDocs` , `getBladePatternDocs` tools to support MCP SSE

## 1.14.0

### Minor Changes

- c5e3a9237: feat(blade): introduced footer and enhance header background for DetailedView

  - **New Component**: Added `DrawerFooter` component with sticky positioning and optional divider in drawer
  - **Enhanced DrawerHeader**: Added `showDivider` prop to control header divider visibility and upgraded gradient pattern from linear to radial
  - **DetailedView Pattern Enhancement**:
    - Add an option to toggle the footer's visibility
    - Ensure the footer remains sticky at all times
    - Upgrade the gradient pattern in the header

## 1.13.0

### Minor Changes

- 9d7546305: feat(blade): added counter input component

## 1.12.2

### Patch Changes

- 4e11809db: chore(blade-mcp): Update Modal knowledgebase with important constraints

## 1.12.1

### Patch Changes

- b964fb7fb: fix(blade-mcp/Box): improve Box knowledgebase UI quality

## 1.12.0

### Minor Changes

- 6d508bbc8: feat(blade-mcp): add donut chart knowledge base

## 1.11.0

### Minor Changes

- 4f9b1ebd3: feat(blade-mcp): add figma to code image attachment in mcp tool call

### Patch Changes

- aae0f0d15: fix(blade-mcp): remove console logs

## 1.10.0

### Minor Changes

- 1b07633c3: feat(blade-mcp): update knowledgebase with BarChart

## 1.9.0

### Minor Changes

- ac1d4fb54: feat(blade): add support for non-dismissible modals & bottomsheet

  Introduces a new prop `isDismissible` in `Modal` and `BottomSheet` which can be used to prevent users from accidentally dismissing modals and bottomSheet by clicking outside or pressing the escape key. When `isDismissible={false}`, the close button is automatically hidden and the modal and bottomSheet can only be closed through explicit user actions.

  ```jsx
  <Modal isOpen={isOpen} isDismissible={false}>
    // .... modal content ....
  </Modal>
  ```

  ```jsx
  <BottomSheet isOpen={isOpen} isDismissible={false}>
    // .... bottomsheet component ....
  </BottomSheet>
  ```

## 1.8.0

### Minor Changes

- dd7e18b43: feat(server): add publishLinesOfCodeMetric tool integration

## 1.7.0

### Minor Changes

- c835336ad: feat(timepicker): added timepicker component

## 1.6.0

### Minor Changes

- ab1773547: feat(blade-mcp): update knowledgebase with AreaChart

## 1.5.0

### Minor Changes

- 2f0e492cd: feat(blade): update knowledge base to support line chart

## 1.4.5

### Patch Changes

- c1b2b96b7: chore(analytics): replace userId with OS-based userName

## 1.4.4

### Patch Changes

- 57d2d9ff2: feat(datepicker): exposing footer prop

## 1.4.3

### Patch Changes

- ea090ffc9: fix(blade-mcp): change index to get correct username in mcp

## 1.4.2

### Patch Changes

- 64b723a1b: feat(blade-mcp): add userName of user in mcp analytics

## 1.4.1

### Patch Changes

- 9cb50cab1: feat(blade-mcp): add constraints to component knowledgebase

## 1.4.0

### Minor Changes

- 5c6b0e949: feat(blade-mcp): add dashboard template pattern

## 1.3.1

### Patch Changes

- ea88e1487: '@razorpay/blade': feat: box now supports `feedback.background` tokens
  '@razorpay/blade-mcp': feat: add confirmation pattern documentation and examples

## 1.3.0

### Minor Changes

- b2467ea18: feat(table): added spanning & nesting
- d7f4084fa: feat(table): added support for grouping

## 1.2.2

### Patch Changes

- b42b8479e: Added correct function definition for the blade checkbox onchange function

## 1.2.1

### Patch Changes

- 2dfa5355b: chore(blade-mcp): changelog tool prompt

## 1.2.0

### Minor Changes

- 6b4729f41: feat(blade-mcp): add changelog tool

## 1.1.2

### Patch Changes

- f0bf2e774: feat: add settings pattern docs

## 1.1.1

### Patch Changes

- d8a9dd202: docs: add EmptyState in knowledgebase

## 1.1.0

### Minor Changes

- a78225edf: feat(blade-mcp): update blade mcp docs for metric and selectable card

## 1.0.1

### Patch Changes

- 50e2ce3cf: feat(mcp/README): update mcp readme with new tools and troubleshooting

## 1.0.0

### Major Changes

- e5bcc887d: feat(blade-mcp): add figma to code mcp tool

## 0.2.6

### Patch Changes

- 49b1b3cce: docs: trimmed knowledgebase for inputgroup and textinput

## 0.2.5

### Patch Changes

- 21b936ce5: docs: add Input Group, updated text input knowledgebase

## 0.2.4

### Patch Changes

- 8beb5e541: feat(blade-mcp): pass directory name to analytics

## 0.2.3

### Patch Changes

- 3d513728b: revert: "chore: update dependencies and improve CI workflow"

## 0.2.2

### Patch Changes

- 16a8f55c5: feat(InfoGroup): remove keyAlign prop
  feat(InfoGroup knowledgebase): update knowledgebase to add InfoGroup component

## 0.2.1

### Patch Changes

- 4fef0f921: feat(knowledgebase): update knowledgebase with constraints

## 0.2.0

### Minor Changes

- 07bf89369: feat(knowledgebase): support for patterns and different types of documentations

## 0.1.12

### Patch Changes

- e6b88620: feat(SideNav): add default position note in knowledgebase

## 0.1.11

### Patch Changes

- 735ec600: fix: update knowledgebase

## 0.1.10

### Patch Changes

- 94621723: Update release.yml

## 0.1.9

### Patch Changes

- b06afe7c: feat(blade-mcp): add runtime check fixes on cursor
- 4c5104ba: feat: add mcp error monitoring & instrumentation

## 0.1.8

### Patch Changes

- 90c22ea9: docs(blade-mcp): add Preview and Full Page Modal knowledgebase

## 0.1.7

### Patch Changes

- 546aceaa3: feat(Card): add maxWidth property to card

## 0.1.6

### Patch Changes

- 5d0264e5: feat(Card): improve card knowledgebase

## 0.1.5

### Patch Changes

- 6868bbd5: feat(blade-mcp): internal refactor of tools, improve prompts and descriptions and add version number to hi blade

## 0.1.4

### Patch Changes

- 8af9f264: feat(blade-mcp): tweaks for non-dev personas

## 0.1.3

### Patch Changes

- 6dd10f5c: fix(Inputs): knowledgebase imports

## 0.1.2

### Patch Changes

- 94f12cf2: feat(blade-mcp): update cursorrules to always be called

## 0.1.1

### Patch Changes

- f43a91bc: feat: add zod resolution

## 0.1.0

### Minor Changes

- 8a12b96a: feat(blade-mcp): add cursorrules, create project, and hi blade tools

## 0.0.5

### Patch Changes

- 5f8e157b: fix: mcp zod version compatibility

## 0.0.4

### Patch Changes

- 30dc7905: fix: publish mcp to npm

## 0.0.3

### Patch Changes

- b24dbe0a: fix: trying the mcp release

## 0.0.2

### Patch Changes

- f966dd83: feat: blade mcp server
