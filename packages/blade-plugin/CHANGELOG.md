# @razorpay/blade-plugin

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
