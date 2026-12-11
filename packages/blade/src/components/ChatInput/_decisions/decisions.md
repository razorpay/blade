# ChatInput

ChatInput is an input component designed for AI chat interfaces. It combines a textarea, file upload, ghost suggestion autocomplete, and a submit action into a single composable input. Think of it as a "prompt input" -- the primary way users compose and send messages in conversational AI experiences.

<img src="./chatinput-thumbnail.png" width="500px" alt="ChatInput component variants" />

## Design

- [Figma - ChatInput](https://www.figma.com/design/QjSexUED296OBCwWwhYKQE/agenticSpark?node-id=116756-67218&m=dev)

## API

Overall structure showing the main usage pattern with a realistic example:

```jsx
import { ChatInput } from '@razorpay/blade/components';

<ChatInput
  value={text}
  onChange={({ value }) => setText(value)}
  onSubmit={({ value, fileList }) => handleSend(value, fileList)}
  placeholder="Ask a question..."
  isGenerating={isWaiting}
  onStop={() => abortGeneration()}
  fileList={files}
  onFileChange={({ fileList }) => setFiles(fileList)}
  onFileRemove={({ file }) => removeFile(file)}
  accept=".jpg,.png,.pdf,.xlsx"
  maxSize={5242880}
  maxCount={5}
  suggestions={[
    'How do I integrate payment gateway?',
    'Show me recent transactions',
    'Help me set up webhooks',
  ]}
  onSuggestionAccept={({ suggestion }) => acceptSuggestion(suggestion)}
  validationState="error"
  errorText="Something went wrong. Please try again."
/>;
```

<details>
  <summary>Alternate API: JSX-based for files and quote</summary>

### Alternate API

In this alternate approach, `files` and `quote` accept `ReactNode` instead of data props. The upload button and file picker remain built-in to ChatInput; only the preview rendering and quote content are fully consumer-controlled.

```jsx
import { ChatInput, ChatInputFilePreview, ChatInputQuote } from '@razorpay/blade/components';

<ChatInput
  value={text}
  onChange={({ value }) => setText(value)}
  onSubmit={({ value }) => handleSubmit(value)}
  placeholder="Ask a question..."
  onFileChange={({ fileList }) => setFiles(fileList)}
  accept=".jpg,.png,.pdf,.xlsx"
  files={
    <>
      <ChatInputFilePreview name="File_Name.xlsx" size="1.3 MB" onRemove={() => removeFile(0)} />
      <ChatInputFilePreview name="File_Name.pdf" size="1.3 MB" onRemove={() => removeFile(1)} />
    </>
  }
  validationState="error"
  onErrorDismiss={() => {
    setValidationState('error');
  }}
  errorText="Something went wrong"
/>;
```

- Pros
  - Full rendering control over file previews and quote content
  - Consumer can use custom components or Blade components for previews
  - Flexible for edge cases (custom file preview states, different quote layouts, any ReactNode as quote content)
- Cons
  - More boilerplate for common cases
  - Less consistency across consumers since each team renders their own previews
  - Consumer needs to manually map files from `onFileChange` to `ChatInputFilePreview` components
  - `onSubmit` cannot easily include the file list since files are consumer-managed JSX (consumer tracks files in their own state)

#### Alternate API Props

#### ChatInputFilePreview

```typescript
type ChatInputFilePreviewProps = {
  /**
   * Name of the file to display
   */
  name: string;

  /**
   * Human-readable file size string (e.g. "1.3 MB")
   */
  size: string;

  /**
   * Callback fired when the remove button on the file preview is clicked
   */
  onRemove?: () => void;

  /**
   * Test ID for automation testing
   */
  testID?: string;
};
```

</details>

### Props

#### ChatInput

```typescript
type ChatInputProps = {
  /**
   * Controlled value of the text input
   */
  value?: string;

  /**
   * Default value of the text input for uncontrolled usage
   */
  defaultValue?: string;

  /**
   * Callback fired when the text input value changes
   */
  onChange?: ({ value }: { value: string }) => void;

  /**
   * Callback fired when the user submits the input (via submit button or Enter key).
   * Receives the current text value and the list of attached files.
   */
  onSubmit?: ({ value, fileList }: { value: string; fileList: BladeFileList }) => void;

  /**
   * Placeholder text shown when the input is empty
   */
  placeholder?: string;

  /**
   * Disables the text input, file upload button, and submit button
   * @default false
   */
  isDisabled?: boolean;

  /**
   * Whether the AI is currently generating a response.
   * When true, the submit button changes to a stop button.
   * @default false
   */
  isGenerating?: boolean;

  /**
   * Callback fired when the user clicks the stop button (visible when isGenerating is true).
   * Use this to cancel an in-flight AI generation.
   */
  onStop?: () => void;

  /**
   * List of attached files. Used for controlled file management.
   * Reuses the BladeFile/BladeFileList types from the FileUpload component.
   */
  fileList?: BladeFileList;

  /**
   * Callback fired when files are selected via the upload button.
   * The upload button ("+ Upload file") is always visible in the action bar.
   */
  onFileChange?: ({ fileList }: { fileList: BladeFileList }) => void;

  /**
   * Callback fired when a file is removed from the attachment previews
   */
  onFileRemove?: ({ file }: { file: BladeFile }) => void;

  /**
   * File types that can be accepted. Follows the HTML input accept attribute format.
   * @example ".jpg,.png,.pdf" or "image/*"
   * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/file#accept
   */
  accept?: string;

  /**
   * Maximum file size in bytes per file
   */
  maxSize?: number;

  /**
   * Maximum number of files that can be attached
   */
  maxCount?: number;

  /**
   * List of ghost suggestions displayed as faded text in the input.
   * When multiple suggestions are provided, they cycle automatically with a crossfade animation.
   * The user can press TAB to accept the currently visible suggestion.
   */
  suggestions?: string[];

  /**
   * Callback fired when the user accepts the currently visible ghost suggestion (via TAB key).
   * Receives the specific suggestion that was active at the time of acceptance.
   */
  onSuggestionAccept?: ({ suggestion }: { suggestion: string }) => void;

  /**
   * Indicates the validation state of the input.
   * When set to 'error', the input border turns red and errorText is displayed below.
   * @default 'none'
   */
  validationState?: 'error' | 'none';

  /**
   * Error message displayed below the input when validationState is 'error'.
   */
  errorText?: string;

  /**
   * Callback fired when the user dismisses the error popup by clicking the close button.
   */
  onErrorDismiss?: () => void;

  /**
   * Accessibility label for the input. Required when no visible label is present.
   */
  accessibilityLabel?: string;

  /**
   * Test ID for automation testing
   */
  testID?: string;
} & StyledPropsBlade;
```

> **Note:** `BladeFile` and `BladeFileList` are reused from the existing [FileUpload component](../../FileUpload/types.ts). `BladeFile` extends the native `File` interface with `id`, `status`, `uploadPercent`, and `errorText` fields.

## Examples

### Basic Usage

File previews appear above the text area when files are attached. The "Upload file" button is always visible in the action bar.

<img src="./chatinput-basic-usage.png" width="500px" alt="ChatInput basic usage with file uploads" />

```jsx
import { ChatInput } from '@razorpay/blade/components';

const ChatWithFiles = () => {
  const [files, setFiles] = useState([]);

  return (
    <ChatInput
      placeholder="Ask a question..."
      onSubmit={({ value, fileList }) => sendMessage(value, fileList)}
      fileList={files}
      onFileChange={({ fileList }) => setFiles(fileList)}
      onFileRemove={({ file }) => setFiles((prev) => prev.filter((f) => f.id !== file.id))}
      accept=".jpg,.png,.pdf,.xlsx"
      maxSize={5 * 1024 * 1024}
      maxCount={5}
    />
  );
};
```

### With Validation Error

When `validationState` is set to `'error'`, the input border turns red and `errorText` is displayed below the input. This is useful for surfacing submission errors or invalid input states.

```jsx
import { ChatInput } from '@razorpay/blade/components';

const ChatWithError = () => {
  const [validationState, setValidationState] = useState('none');

  return (
    <ChatInput
      placeholder="Ask a question..."
      validationState={validationState}
      errorText="Something went wrong. Please try again."
      onErrorDismiss={() => setValidationState('none')}
      onSubmit={({ value }) => {
        const result = sendMessage(value);
        if (!result.ok) setValidationState('error');
      }}
    />
  );
};
```

### With Ghost Suggestions

Ghost suggestions appear as faded text after the cursor. When multiple suggestions are provided, they cycle automatically with a crossfade animation. The user presses TAB to accept the currently visible suggestion.

<img src="./chatinput-ghost-suggestions.png" width="500px" alt="ChatInput with ghost suggestions" />

```jsx
import { ChatInput } from '@razorpay/blade/components';

const ChatWithSuggestions = () => {
  const [suggestions, setSuggestions] = useState([
    'Ask Ray anything related to Razorpay',
    'Show me recent transactions',
    'Help me set up webhooks',
  ]);

  return (
    <ChatInput
      placeholder="Ask a question..."
      onSubmit={({ value }) => sendMessage(value)}
      suggestions={suggestions}
      onSuggestionAccept={({ suggestion }) => {
        console.log('Accepted:', suggestion);
        setSuggestions([]);
      }}
    />
  );
};
```

### Stop Generation

When `isGenerating` is true, the submit button changes to a stop button. Clicking it fires `onStop`, allowing the user to cancel an in-flight AI generation.

<img src="./chatinput-stop-generation.png" width="500px" alt="ChatInput stop generation" />

```jsx
import { ChatInput } from '@razorpay/blade/components';

const ChatWithStop = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const abortRef = useRef(null);

  return (
    <ChatInput
      placeholder="Ask a question..."
      isGenerating={isGenerating}
      onSubmit={async ({ value }) => {
        const controller = new AbortController();
        abortRef.current = controller;
        setIsGenerating(true);
        await streamResponse(value, { signal: controller.signal });
        setIsGenerating(false);
      }}
      onStop={() => {
        abortRef.current?.abort();
        setIsGenerating(false);
      }}
    />
  );
};
```

### Full Featured

Combining all features -- file upload, ghost suggestion, stop generation, and validation error.

```jsx
import { ChatInput } from '@razorpay/blade/components';

const FullFeaturedChat = () => {
  const [text, setText] = useState('');
  const [files, setFiles] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [validationState, setValidationState] = useState('none');
  const abortRef = useRef(null);
  const [suggestions, setSuggestions] = useState([
    'How do I integrate payment gateway?',
    'Show me recent transactions',
    'Help me set up webhooks',
  ]);

  const handleSubmit = async ({ value, fileList }) => {
    setValidationState('none');
    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);
    const result = await sendMessage({
      text: value,
      files: fileList,
      signal: controller.signal,
    });
    if (!result.ok) setValidationState('error');
    setText('');
    setFiles([]);
    setSuggestions([]);
    setIsGenerating(false);
  };

  return (
    <ChatInput
      value={text}
      onChange={({ value }) => setText(value)}
      onSubmit={handleSubmit}
      placeholder="Ask a question..."
      isGenerating={isGenerating}
      onStop={() => {
        abortRef.current?.abort();
        setIsGenerating(false);
      }}
      fileList={files}
      onFileChange={({ fileList }) => setFiles(fileList)}
      onFileRemove={({ file }) => setFiles((prev) => prev.filter((f) => f.id !== file.id))}
      accept=".jpg,.png,.pdf,.xlsx"
      maxSize={5 * 1024 * 1024}
      maxCount={5}
      suggestions={suggestions}
      onSuggestionAccept={({ suggestion }) => {
        setText(suggestion);
        setSuggestions([]);
      }}
      validationState={validationState}
      errorText="Something went wrong. Please try again."
    />
  );
};
```

## File Preview Behaviour

### File Items Size to Their Content

Each file in the preview row is a `FileUploadItem` with the private `_isCompact` option: a 32px one-line chip as wide as its file name. Names longer than 120px end in an ellipsis, so one long name can't push the others out of view.

- The row sets no width on each item. It used to give every item a fixed `200px`, which left uneven gaps once items sized themselves.
- The row scrolls horizontally when the chips don't fit. On web it keeps a little room below the chips so a failed chip's keyboard focus ring isn't clipped.
- A failed file shows its `errorText` in a Tooltip and offers retry before × when `onFileReupload` is set. × always stays, so a file that keeps failing can be removed.

### Autoscroll to Latest File

Whenever files are added (or the list changes), the file preview row automatically scrolls to the rightmost position so the most recently added file is always visible. This is implemented by setting `scrollLeft = scrollWidth` on the scroll container after each render in which `files` changes.

## Submit Disabled Behaviour

### Implicit Disable on Error or Uploading Files

The submit button (and Enter key) is blocked whenever:

- There is no text **and** no files, **or**
- Any attached file has `status === 'error'`, **or**
- Any attached file has `status === 'uploading'`

The uploading guard prevents `onSubmit` from receiving a not-yet-ready file in `fileList`.

### No Extra Tooltip or Error Text for the File-Driven Disable

When submit is disabled because of an error or uploading file, no additional tooltip or `errorText` is surfaced on the submit button itself. The visual feedback is already present on the `FileUploadItem` chip (red error state, spinner for uploading). Adding a redundant tooltip or `errorText` slot message would duplicate that signal without adding clarity. If a consumer needs custom messaging they can use the `validationState` / `errorText` props.

## Accessibility

- **Keyboard Navigation:**
  - `Enter` submits the message (fires `onSubmit`)
  - `Shift + Enter` inserts a new line in the textarea
  - `TAB` accepts the ghost suggestion when `suggestions` is present
  - `Escape` clears the current ghost suggestion
  - Upload button and submit button are focusable and activatable via `Space`/`Enter`
- **ARIA Attributes:**
  - The textarea uses `role="textbox"` with `aria-multiline="true"`
  - The submit button uses `aria-label="Submit"` (or equivalent)
  - The upload button uses `aria-label="Upload file"`
  - File preview cards include `aria-label` with the file name and a remove button with `aria-label="Remove {filename}"`
  - When `validationState` is `'error'`, the textarea gets `aria-invalid="true"` and `aria-describedby` points to the error text element
  - When `isGenerating` is true, the submit button's label changes to `aria-label="Stop generation"` to indicate the stop action
- **Screen Reader:**
  - The `accessibilityLabel` prop is used as `aria-label` on the main input when no visible label is present
  - Ghost suggestion text is announced via `aria-describedby` so screen readers can read the suggestion
  - File attachment count is announced when files are added or removed

## AI Elements Update (October 2026)

ChatInput takes the AI Elements design (Figma: the Chat Input component, merged from the AI Elements page). Props stay compatible: every new prop is optional, and no prop is renamed, removed or retyped. The look changes for everyone.

### Look

- The "+" is an icon-only ghost button (an internal `ChatInputButton`, not exported) instead of the "Upload file" text link. Its accessible name stayed "Upload file" until December 2026 (see Tooltips and Names). With `actionMenu` it opens a Blade `Menu` instead of the file picker.
- Send is a neutral (black) primary button. The accessible names "Submit" and "Stop generation" stayed until December 2026. (This update first hid Send until there was text or a file. See Send Always Shows, and Tooltips and Names.)
- At rest the border is `surface.border.gray.muted` (a see-through grey), through BaseInput's internal `restBorderColor`. Focus shows a 1.5 px (`border.width.thick`) primary border with no focus ring, through `focusIndicator="border"`. Every other input keeps its border and ring.
- Hover lights the border only near the pointer: a 1.5 px, 200 x 94 px oval of primary blue fading through `interactive.border.primary.faded`. It trails the pointer by `duration.2xquick` and fades in as the pointer comes within about 114 px of the box. It is off while focused, off for touch, and does not trail with reduced motion.
- The shadow is `elevation.lowRaised` and the text starts at one line. In the two-row layout the text has `spacing.5` (16 px) above and below and starts `spacing.6` (20 px) in, through BaseInput's internal `paddingX`, and the toolbar sits straight under it. That keeps the box at 96 px while making the space above the text (about 21 px) match the space below the "+" (about 23 px); with 12 px the text sat high and the "+" low. The one-row bar keeps `spacing.4` (12 px) so it stays 44 px. The corner radius stays `large`, and the caret is `interactive.border.primary.default`.
- Stop is a ghost `ChatInputButton` with `StopCircleIcon`, so a long reply doesn't keep a black button in view.
- The buttons keep their sizes: 32 px (`small`) in the two-row toolbar and 28 px (`xsmall`) in the one-row bar, which keeps that bar at 44 px. We tried 36 px buttons and a 60 px bar to match the design team's flow 9 box, and went back.

### Voice Input and Help Text

`onVoiceInput` shows a mic (`MicIcon` in the same ghost button as the file button) just before Send, 8 px apart, on web and native. It does not move: Send always shows, so there is no gap for the mic to fill. (While Send was hidden, the mic moved into Send's place.) There is no mic without it, so no product gets a button it can't handle. `helpText` shows a muted body-small line `spacing.4` under the box, centred. On web the text box is described by it; BaseInput only links its own form hint, so ChatInput sets `aria-describedby` itself.

### Status

`status` (`ready`, `submitted`, `streaming`, `error`) decides the button: Send, Stop or Retry. `submitted` and `streaming` both show the ghost Stop: chat apps switch Send to Stop the moment a message is sent, and the AI SDK examples show Stop for both states, so a request that hasn't started streaming can be cancelled too. (An earlier version showed a loader on Send while `submitted`; reviewers found it odd, since chat products don't do that.) `isGenerating` still works but is deprecated in favour of `status="streaming"`, and will be removed in a future major; `status` wins when both are set. Retry calls `onSubmit` again with the last message sent, since that is the one that failed, even if the box has been cleared (a controlled `value` usually is) or edited since. Before anything has been sent, it uses what is in the box. It is disabled only when there is no `onSubmit` or nothing to send. A reviewer suggested showing Send next to Retry, with an `onRetry`, so an edited message can be sent with a click. We kept one button: Retry re-sends the failed message, and Enter sends edited text as a new message. A product that wants Send back can move `status` to `ready` once the text is edited. While `submitted`, Enter does not send again, matching the disabled loader. While `streaming`, Enter still calls `onSubmit` so the product can queue the next message or ignore it. The names `submitted` and `streaming` match the Vercel AI SDK's `useChat` status, so its value can be passed straight through; that is why it is `submitted`, not `submitting`. `status="error"` is about the request, while `validationState="error"` is about what was typed or attached. `onStop` stays optional rather than required with `streaming` (a discriminated union would make every consumer that spreads a `status` variable narrow it first). Instead, Stop is disabled when there is no `onStop`, so it never looks like it works when it doesn't, and Blade warns in development. On native, the web-only props (`actionMenu`, `commands`, `onCommandSelect`, `maxCount`, `maxSize`, `onFileError`, `dropTarget`, `showAmbientBorder`) log one development warning per mount, following `FileUpload`. Commands use `title` for their text, like `ActionListItem` and `MenuItem`. The title is the plain name (`refund`) and ChatInput adds the slash, so every product shows commands the same way. The list closes when the text box loses focus and opens again when focus comes back. `clearOnSubmit` warns in development, once per mount, when `onSubmit` returns no promise, and `commands` warns when there is no `onCommandSelect`, since a pick would only clear the text.

### Compact Size

`size="small"` is one 44 px row with the "+" and Send inline (BaseInput `visualsAlignment="bottom"` keeps them on the last line). Once the text needs a second line it opens into the `medium` layout and stays open until the text is cleared, so it never flips back and forth while typing. On React Native it stays one row and grows, as in the closed draft PR #4076 this builds on.

### Floating Bar (December 2026)

`variant="floating"` (first built as `size="floating"`, see Variant Replaces Size below) is a bar that floats over page content, such as an ask bar pinned to the bottom of the screen. It is one look with one size:

- One 56 px row with 32 px (`small`) buttons, 12 px from the top, bottom and side edges, with an 8 px gap to the text. The text is one 20 px line with 18 px above and below. Once the text needs a second line it opens into the two-row layout, as `size="small"` does. On React Native it stays one row and grows, as `small` does there.
- The shadow is `elevation.highRaised` instead of `lowRaised`, on web and native. Fill, border, corner radius, caret, hover glow and focus (the 1.5 px primary border, no ring) stay as in the default input. A lift on hover (up 1 px, a deeper shadow), alone and with the glow, was tried and dropped (designer call): the floating bar keeps the same pointer glow as the default input. There is no backdrop blur.
- It grows 4 px wider and 2 px taller from its centre while it has focus, as in the V3 ask bar (618 x 56 to 622 x 58). Only the frame grows. A transform scale would scale the text too, and changing the box size would push the page around it. Instead, BaseInput's focus ring wrapper (which casts the shadow) reaches out with negative margins and a wider width, and the input wrapper inside it (fill and border) pads its content back in by the same amount. ChatInput sets this through its own styled wrapper on BaseInput's `focus-ring-wrapper` and `__blade-base-input-wrapper` classes, as `ColorInput` does, so BaseInput and its other consumers do not change. The grow uses the focus border's motion (`duration.xgentle`, `easing.emphasized`). With reduced motion it does not grow: a `@media (prefers-reduced-motion: reduce)` rule in the same styles keeps the frame at its normal size, as `ChatInputAmbientBorder` does. The rule repeats the class once more, so it wins over the grow rules. It replaced a `matchMedia` hook, so the grow needs no JavaScript and the server render is right. It does not grow on React Native.

Why one enum, not a boolean: the three layouts are one choice, so one enum shows all of them and allows no impossible pairs. We first built `isFloating`, a boolean next to `size`. It needed a rule that `size` is ignored with it, and a development warning for that rule. Grow on focus is part of the floating look, so it is not a prop. The enum was first `size` and is now `variant` (see below).

`medium` (96 px) and `small` (44 px, 28 px buttons) stay as above. Both one-row bars come from one table, `chatInputCompactRow` in `chatInputTokens.ts`, keyed `default` (44 px, `xsmall`) and `floating` (56 px, `small`). `getChatInputCompactLayout` derives the text padding and the button insets from the row height and button size, so both rows stay centred.

A 56 px `size="small"` for every product was tried on this branch and dropped: it would reverse the 44 px decision above for products that did not ask for it. The 56 px row belongs to the floating bar, which sits over page content and needs a bigger target.

### Variant Replaces Size (December 2026)

On 2026-12-08 the reviewer, Blade's ChatInput API owner, asked for `variant` in place of `size`. Floating is a look, not a size. So the layout is now `variant`:

- `default`: the text above a toolbar. This was `size="medium"`.
- `compact`: the 44 px one-row bar. This was `size="small"`.
- `floating`: the 56 px floating bar. This was `size="floating"`, which never shipped.

`variant` replaces the `size` enum and the earlier `isFloating` boolean. `size` stays, deprecated, with its shipped type `'small' | 'medium'`, because `size="small"` shipped in 12.133.0. `small` maps to `compact` and `medium` to `default`. When both are set, `variant` wins. In development, Blade warns once per mount when `size` is set, on web and native. The next major removes `size`.

### Send Always Shows (December 2026)

Send now shows on every ChatInput. This reverses the AI Elements choice to hide Send until there was text or a file. The reason, a designer call: a hidden Send hides what Enter does, so people can't see that the box sends. The fade, the spring-in and the mic's move into Send's place are gone with it. Stop and Retry behave as before.

- While the box is empty (no text and no file, `status="ready"`) Send is Blade's secondary button, disabled.
- With text or a file it is the neutral (black) primary button. A file that is uploading or failed keeps it disabled, because there is something to send but it cannot go yet.
- With `isDisabled` both looks are disabled.

We tried other empty looks first (designer calls):

- A disabled primary button. It looked broken next to the black Send.
- An enabled secondary button whose click put the caret in the box. Easy to miss.
- A tooltip such as "Type a message first". Blade's `Tooltip` opens only on hover or focus, not on a click, and a tooltip as an error mixes two jobs.
- A shake on a click, and an error message after 3 clicks within 2 seconds. It worked, but it needed new motion, a new prop and more code than the problem is worth.

The disabled secondary button won: it reads as "nothing to send yet" and needs no extra code.

`sendIconDirection` (`up` or `right`, default `up`) picks the arrow on Send. The input decides where the message goes: inside a chat thread it goes up into the thread; an input that starts a chat, such as on a home page, takes you forward, to the right. Only Send changes. Stop and Retry keep their icons.

### File Button (December 2026)

Without `actionMenu`, the file button is a paperclip ("Attach file"), on web and native: a paperclip says "attach a file", and the "+" says "add something", which fits a menu that offers more than files. With `actionMenu` it stays a "+" ("Add to chat").

- Where the toolbar has its own row (`medium`, and `small` or `floating` once the text wraps) the paperclip sits on the left, where the "+" was.
- Where the buttons share one row with the text (`small` and `floating` before the text wraps) it sits on the right, before the mic and Send. A lone button on the left of a one-row bar pushes the text in and reads as part of the text.
- With `actionMenu` the "+" stays on the left in every layout.

We first planned a `fileUploadIcon` prop (`plus` or `paperclip`). It never shipped: the icon follows from `actionMenu`, so a prop would only allow the wrong pairs.

### Tooltips and Names (December 2026)

On web every icon button in ChatInput shows a Blade `Tooltip` on hover and on keyboard focus. Its text is the button's accessible name, so what people see and what a screen reader says are the same. The tooltips only name the button; they never carry an error.

On hover they open after 2 seconds (`motion.delay.long`) and close after `motion.delay.moderate`, so the icons don't flash tooltips as the pointer passes on its way to the text. Blade's `Tooltip` has no delay prop: it reads the delay from floating-ui's `FloatingDelayGroup`, and BladeProvider sets 300 ms. ChatInput wraps only its button groups in their own `FloatingDelayGroup`: the toolbar row, and the leading and trailing buttons of the one-row bar. Other tooltips in ChatInput, such as on a file chip or in `header`, keep BladeProvider's 300 ms and its shared group. An earlier version wrapped the whole component, so those tooltips also waited 2 seconds. On keyboard focus the tooltip opens at once.

| Button                             | Name and tooltip | Name before        |
| ---------------------------------- | ---------------- | ------------------ |
| Send                               | Send             | Submit             |
| Stop                               | Stop             | Stop generation    |
| Retry                              | Retry            | Retry              |
| "+" or paperclip, file picker only | Attach file      | Upload file        |
| "+" that opens `actionMenu`        | Add to chat      | Add files and more |
| Mic                                | Voice input      | Voice input        |

The new names are shorter and match the tooltips. "Add to chat" fits a menu that offers more than files. This breaks consumer tests that find a button by an old name, such as `getByRole('button', { name: 'Submit' })`.

- React Native has no tooltips. Blade's native `Tooltip` opens on tap, so a tap on Send would send and show a tooltip at once. The buttons keep the same accessible names. A platform file pair, `ChatInputTooltip.web.tsx` and `ChatInputTooltip.native.tsx`, keeps the shared button files free of platform checks.
- A disabled button keeps its tooltip wrapper, so a button never remounts and loses focus when it turns on or off. Whether a disabled button shows a tooltip on hover depends on the browser.
- Blade's web `Tooltip` sets `aria-label` on its trigger, but `BaseButton` drops that prop. The accessible name always comes from the button's own label.

### Clear On Submit

Clearing is opt-in through `clearOnSubmit` (default `false`), so an existing `async` handler on an uncontrolled ChatInput keeps today's behaviour. We first inferred it from a promise return value, but that silently changed behaviour for the most common handler shape. With `clearOnSubmit`, ChatInput clears what was sent once the promise from `onSubmit` resolves and keeps it if it rejects. It only clears what it owns: the text without a `value` prop and the files without a `fileList` prop, so controlled values (react-hook-form, Formik) are never touched. `onSubmit` stays typed as returning `void`: an `async` handler already fits that type, and widening it to `void | Promise<unknown>` would break handlers that return some other value. The promise is detected at runtime. `maxCount` and `maxSize` match `FileUpload`. Only the sent text and files are cleared: anything typed or attached while the request was in flight stays. On web, clearing files also calls `onFileChange` with an empty list; on native it does not, because there `onFileChange` means "open your file picker". Without `clearOnSubmit`, or when `onSubmit` returns nothing, ChatInput never clears the box itself. Both platforms share `useChatInputSubmit`.

### Slash Commands

Typing `/` at the start of the text opens a list of `commands` above the input, filtered by what follows the slash. Arrow keys move, Enter picks, and Escape or Tab closes it (Tab then moves focus on). Focus stays in the text box. With `commands`, the text box carries `aria-haspopup="listbox"`, `aria-controls` (the list) and `aria-activedescendant` (the highlighted option), through BaseInput's `hasPopup` and `popupId`. It stays `role="textbox"`: axe rejects `role="combobox"` on a textarea (`aria-allowed-role`), and a textbox may not carry `aria-expanded`, so BaseInput leaves that out when the role is `textbox`.

### Files

The picker, paste and drop all go through one check (`validateChatInputFiles`): `accept`, then `maxSize`, then `maxCount`. Each file that is not added calls `onFileError` with a code and a message, after `onFileChange` for the files that were added, so a product that clears its error when files change still shows it. Before this, pasted files skipped `accept`. These checks only guide people in the browser; the server must still check every file. `dropTarget="page"` listens on `window` and only reacts to drags that carry files. `dropTarget="none"` turns dropping off for pages with their own drop zone. When `showFileUpload` is `false` (or the deprecated `hideFileUpload` is set) without an `actionMenu` there is no visible way to attach files, so drop is off too. Paste keeps working, as it always has, so products that hide the "+" but rely on pasting images are not affected.

### Ambient Border

`showAmbientBorder` draws a 1 px masked ring over BaseInput's border. It is `interactive.border.primary.faded` with a brighter `interactive.border.primary.default` streak. It stays opt-in, so existing ChatInputs don't start animating. While the box is hovered or focused the whole ring fades out, since those states show their own border; it keeps running underneath, so it picks up where it was. (An earlier version turned the streak into a white shine on focus instead.) The streak is a dash on an SVG copy of the rounded outline (`pathLength` 100, animated `stroke-dashoffset`), so it is the same share of the outline at any size and only ever lights the edge it is passing. An earlier version moved a glow square with CSS `offset-path`; on the 44 px compact box the square was taller than the box and lit the top and bottom borders at once. The streak goes counterclockwise, once every 15 seconds (a component constant: motion tokens stop at 960 ms). One streak element runs one animation. Reduced motion shows the plain ring; forced colours, `validationState="error"`, `status="error"` and disabled turn it off. It replaces the pulsing border in PR #4068, which will be closed. On React Native the prop shows the plain borders.

### Not In This Change

- `tools`: tool buttons and the model picker need a public button, and `ChatInputButton` stays internal for now.
- Smooth height animation and Backspace removing the last attachment.

## Open Questions

- Should the textarea auto-resize as the user types (grow vertically up to a max height)? Or should it have a fixed height with scroll?
- What should happen when the user presses `TAB` and there is no suggestion? Should it behave as normal tab (move focus) or be a no-op?
- ~~Should `isLoading` turn the submit button into a "stop" button that fires an `onStop` callback?~~ **Resolved:** Renamed to `isGenerating` + `onStop`. When `isGenerating` is true, the submit button becomes a stop button that fires `onStop`.

## References

- [Vercel AI SDK - useChat](https://sdk.vercel.ai/docs/reference/ai-sdk-ui/use-chat)
- [Ant Design X - Sender](https://x.ant.design/components/sender)
- [Assistant UI - Thread](https://www.assistant-ui.com/docs/ui/Thread)
- [ChatBot UI](https://github.com/mckaywrigley/chatbot-ui)
- Blade FileUpload -- [`packages/blade/src/components/FileUpload`](../../FileUpload/) for `BladeFile`/`BladeFileList` types and file upload patterns
- Blade TextArea -- [`packages/blade/src/components/Input/TextArea`](../../Input/TextArea/) for textarea input patterns
- Blade ChatMessage -- [`packages/blade/src/components/ChatMessage`](../../ChatMessage/) for existing chat component patterns
