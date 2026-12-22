# @razorpay/blade-plugin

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

- c67f7b0: feat(blade-svelte): add `autoPlayInterval` to Carousel to set the auto-play pace in ms (default 6000)
- c67f7b0: feat(blade-svelte): add `isInputReadOnly` to CounterInput to make its number field read-only while the buttons still step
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
- 75ed30e: fix(blade): RazorSense 2.0 adjusts to the device both ways. A page starts at its device's level (today's RazorSense's GPU class: a known weak GPU a step or two down) and steps back up once frames hold again, so a short stall no longer cuts quality for the rest of the page. Its steps down cut pixels on any screen (every other frame, then its canvas at 0.75 and 0.5 of a CSS px) and meet a sharp drop within about a second. RazorSenseBackground keeps its canvas within a pixel budget on big screens. RazorSenseSuccess plays its orb on a page with other RazorSense pieces or below the fold. Each blur, and a small shape's outline, is drawn only over its shape's box, and at rest RazorSenseChat's canvas covers only its strip: the voice look's GPU time halves, with the same picture. Each piece downloads only its color scheme's look; a new color scheme downloads its own then, and the one on screen stays until it's in.
- 75ed30e: docs(blade-plugin): add knowledgebase docs for RazorSenseLoader, RazorSenseChatBackground, RazorSenseChat, RazorSenseThinking, RazorSenseBottomWave, RazorSenseBackground and RazorSenseSuccess, and describe how RazorSense's presets now draw with RazorSense 2.0
- 75ed30e: feat(blade): RazorSense 2.0's big piece and success moment. `RazorSenseBackground` is the login page's big RazorSense as a page background: it fills its box, draws only the part of the piece inside it, and plays its loop, drift and colour loop on one canvas. `RazorSenseSuccess` is the success orb rising into place, then turning into Blade's success badge with its check; it plays once when it mounts and calls `onComplete`. Its `orbSize` sets the orb's settled size as a factor of its tuned size, from 0.4 to 1.5 (the dashboard's all-clear card uses 0.47). With `showBadge={false}` it has no badge of its own: the orb and its white tick fade out, and `onSettle`, called as the tick lands, tells a screen to bring in its own badge (the dashboard's all-clear card: `showBadge={false}`, `orbSize={0.47}`). Its `playbackRate` plays the whole piece faster or slower (as `RazorSense`'s `playbackRate`), `onSettle` and `onComplete` with it (the dashboard's all-clear card: 1.725; held between 0.5 and 2). Both follow Blade's color scheme, each with its own light and dark tuning. Paused from when it mounts, `RazorSenseBackground` shows its still and uses no GPU memory until it plays.
- 75ed30e: feat(blade): RazorSense 2.0 states, with the same props as Ray: `isOffline` (`RazorSenseChatBackground` fades away, the chat's bottom strip drops below the page), `isListening` with the page's own `voiceStream` (the voice dashboard on a landing, the voice bottom on a chat's strip; it never opens the microphone itself) and, on `RazorSenseChat` and `RazorSenseBottomWave`, `outcome` (`'success'` or `'error'`: the strip's green or red wave, once). Each state is loaded the first time it's wanted and draws on the component's existing canvas.

## 1.34.1

### Patch Changes

- 7dbd208ae: fix(blade-svelte): modals no longer make the page inert, so partner popups stay clickable; icon font without `wawoff2`; font files exported

  - **Overlays (action needed on upgrade)**: an open Modal, BottomSheet or Drawer no longer makes the page inert. Put `inert={isModalOpen()}` (new, from `/components`) on what a modal must block, inside the provider or beside it; without it, a screen reader can still reach the page behind the modal. Blade leaves the rest of the page alone, so a partner SDK's popup added to `<body>` (Apple Pay's QR sheet in Chrome) stays clickable.
  - **Inputs**: fill, border and focus ring animate as Blade React's `baseInput` (over `xgentle`, `emphasized`, the ring growing out of the box), and the ring's colour no longer fades in from the text colour. TextInput's 4px edge padding moves from the box onto the part at each edge, so the control, and the browser's autofill tint, reaches the field's frame.
  - **PhoneNumberInput**: no clear button, and `onClearButtonClick` is gone: a phone number is not a search term. An app that passed `onClearButtonClick` drops it.
  - **Icon font**: the vite/webpack plugin writes the WOFF2 with Node's own Brotli (and WOFF2's `glyf` transform) and drops `wawoff2`, whose bundled Brotli decoder has an out-of-bounds write advisory.
  - **Fonts**: `@razorpay/blade-svelte/fonts/*` exports the font files `blade.css` loads (`inter-regular.woff2`, `inter-medium.woff2`, `inter-semibold.woff2`, `tasa.woff2`), for a page that registers the faces itself (with `FontFace`) instead of loading `blade.css`.

- 73f76af2d: feat(ChatInput): AI Elements look, `status`, compact size, context chips, "+" menu, slash commands, file limits, voice input, help text and ambient border

  No prop is renamed, removed or retyped, so no code has to change. New optional props:

  - `status`: `ready`, `submitted`, `streaming` or `error`, for Send, Stop (while the request is on its way or the reply streams) or Retry. Retry sends the last message again, even if the box was cleared. `isGenerating` still works but is now deprecated: use `status="streaming"`. Blade warns in development when Stop shows without `onStop`.
  - `size="small"`: a compact one-row composer that opens into the full layout once the text wraps.
  - `header`: context chips (Blade `Tag`s) above the text.
  - `actionMenu`: a `MenuOverlay` the "+" opens instead of the file picker, or a function that receives `openFilePicker` so a menu item can still open it (web).
  - `commands` and `onCommandSelect`: slash commands (web). Each command has `value`, `title` (the name without the slash; ChatInput adds it) and an optional `description`, like `ActionListItem`.
  - `maxCount`, `maxSize` and `onFileError`: file limits for picked, pasted and dropped files (web). They only guide people; servers must still check files.
  - `dropTarget`: drop files on the input (default), anywhere on the page, or `none` to turn dropping off (web). With `showFileUpload={false}` and no `actionMenu`, dropping is off too; pasting files works as before.
  - `showFileUpload`: shows the "+" file picker button (default `true`). It replaces `hideFileUpload`, which still works but is now deprecated: use `showFileUpload={false}`.
  - `showAmbientBorder`: a slow, decorative blue border (one lap every 15 s) that fades out while the box is hovered or focused.
  - `onVoiceInput`: shows a mic just before Send and is called when it is pressed.
  - `helpText`: a short muted line under the box, which also describes the text box for screen readers on web.
  - `clearOnSubmit` (opt-in): when `onSubmit` returns a promise, ChatInput clears what it sent once it resolves (only the text and files it owns, so controlled values are untouched) and keeps it when it rejects.

  What every ChatInput shows now: an icon-only "+" instead of the "Upload file" link, a neutral Send that is hidden until there is something to send (it used to show disabled), a lighter, see-through border at rest, a 1.5 px blue focus border without a focus ring, a hover glow that follows the pointer along the border, text that starts 20 px in, a lower shadow, one-line text so an empty box is shorter, a blue caret, a Send that springs in, and a quiet ghost Stop button, and attached files as 32px chips sitting side by side instead of 200px-wide cards. Enter no longer sends while an input method editor is composing text, and pasting text together with an image (for example from a spreadsheet) keeps the text and attaches the image. Pasted files now follow `accept`. Visual snapshots will change, and tests that look for a disabled Submit in an empty box need updating. The accessible names "Submit", "Stop generation" and "Upload file" are unchanged.

  BaseInput gets internal `focusIndicator`, `restBorderColor`, `paddingX`, `visualsAlignment` and `autoGrowMinHeight` options used by ChatInput; other inputs are unchanged. The ChatInput knowledgebase doc covers the new props.

## 1.34.0

### Minor Changes

- 0dc38d46d: feat(Heading): add `variant="serif"` for the agentic dashboard hero heading

  - `<Heading variant="serif" />` renders in PT Serif at the 2xlarge size and regular weight (Latin subset, ~14.5 KB WOFF2). The variant fixes its own size and weight; passing a different `size` or `weight` throws in dev.
  - `fonts.css` declares PT Serif plus a size-adjusted Georgia fallback to keep layout shift minimal. Browsers only download the font on pages that render a serif heading.
  - PT Serif is not added to the theme's font family tokens, so it can't be used outside this heading. Web only for now; on React Native the serif variant is ignored with a dev warning.
  - Blade agent plugin: the `blade` skill gets a guardrail step. Once an agent finishes its edits, it checks the lines it added for `variant="serif"` and either reverts them or marks the agentic dashboard hero heading with a `blade-allow-serif` comment.

### Patch Changes

- 4eb408183: feat(Drawer): support up to two trailing actions in `DrawerHeader`

  `DrawerHeader`'s `trailing` now accepts an array of up to two icon-only actions (`IconButton`, or `Button` with only an `icon`), shown before the close button. Use it for actions like moving between records (previous / next) without closing the drawer. A single trailing element works as before.

- 0f8c91afc: feat(FunnelChart): add `ChartFunnelWrapper` and `ChartFunnel`

  A new chart that shows how many reach each step of a sequence. It wraps Recharts' `FunnelChart` and `Funnel` with Blade tokens: each step is a trapezoid labelled with its name and share of the first step, and hovering a step shows its count in `ChartTooltip`. Web only.

## 1.33.3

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

## 1.33.2

### Patch Changes

- df3bec8ef: fix(blade-svelte): guard the paths a 0.x app trips on

  - **PhoneNumberInput**: `country` defaults to `'IN'`, as Blade React's, instead of the first country by name (Afghanistan); `countryLabel` is optional, `'Country'` by default, instead of rendering `undefined` into the button's name.
  - **OTPInput**: a composing soft keyboard's keydown (`Unidentified`, keyCode 229, `Process`, `isComposing`) is left to `input`, so Android keyboards fill the cells.
  - **Button**: hover, press and focus looks apply only while enabled; a disabled or busy button under a pointer no longer paints as enabled, and a busy one shows no focus ring.
  - **Overlays**: `onDismiss`'s event takes `preventDefault()`, which keeps a dismissible modal, sheet or drawer open for that dismissal (ask first, then `close()`), without hiding the close button as `isDismissible={false}` does.
  - **Overlays**: focus returns to the opener without the browser's scroll jump, as it moved in.
  - **README**: a migration table from 0.x, pointing at the lint `allow` option and token repointing.

- a6c5ce006: feat(blade-svelte): add the new icons from Blade React
- a62de405e: feat(blade-svelte): add the new icons from Blade React
- a62de405e: feat(icons): add ListTodoIcon, ListChecksIcon, TerminalIcon and 2 more

## 1.33.1

### Patch Changes

- 95b9daa92: feat(blade-plugin): expand the blade-svelte knowledgebase

  - The `blade-svelte` skill covers the Tailwind implementation of `@razorpay/blade-svelte`: general docs for setup and conventions (including the app shell BladeProvider's overlays rely on), styling with Blade's token classes, theming through CSS variables, adapters and the icon list.
  - Its examples are compiled and checked against the package's exports, props and class lint in CI.

## 1.33.0

### Minor Changes

- bd9d3e0d1: feat(blade-plugin): add blade-svelte support

  - New `blade-svelte` skill with a knowledgebase for every public `@razorpay/blade-svelte` component, a Svelte setup guide, the Svelte icon list, and the shared token and white-labelling docs.
  - Skill scripts send `Blade Plugin Tool Called` instead of `Blade MCP Tool Called`, with a `framework` property (`react` or `svelte`). The `blade-svelte` skill reports lines of code like the `blade` skill.
  - Hooks detect whether a project uses `@razorpay/blade`, `@razorpay/blade-svelte` or both, and point the agent at the matching skill.
  - `blade-plugin` now versions independently of `blade-mcp`.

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
