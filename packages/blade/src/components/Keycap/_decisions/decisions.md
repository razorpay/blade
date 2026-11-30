# Keycap

Keycap and KeyboardShortcut show keyboard shortcuts as keys. `Keycap` is one key, for example `K` or `Esc`. `KeyboardShortcut` is a combo of keys, with Mac or Windows labels. Use them in menus, tooltips, empty states and help text, in place of a Badge, a Chip or plain text.

## Design

- Figma link to follow. The base is the SideKick ask bar keycap.

## API

```jsx
import { Keycap, KeyboardShortcut, Text } from '@razorpay/blade/components';

<Text>
  Press <Keycap>Esc</Keycap> to close
</Text>;

// Mac: ⌘ K. Windows: Ctrl + K. Screen readers: "Command K" or "Control K".
<KeyboardShortcut keys={['mod', 'k']} />;
```

<details>
  <summary>Alternate APIs</summary>

### One component for one key and for a combo

```jsx
<Keycap keys={['mod', 'k']} />
<Keycap keys="Esc" />
```

- Pros
  - One name to learn.
- Cons
  - One prop takes two shapes, and the single key case carries combo props such as `platform` and `pressedKeys`.
  - A product cannot place one cap in text without the combo logic.

### Combo only

```jsx
<KeyboardShortcut keys={['esc']} />
```

- Pros
  - One component.
- Cons
  - No way to show a key that has no name in the key map, without the platform logic.

</details>

### Props

#### Keycap

```typescript
type KeycapProps = {
  /**
   * The label on the key. For example `K` or `Esc`.
   */
  children: string;
  /**
   * Sets the size of the key. Heights are 14, 16, 20 and 24px, the same as Badge.
   *
   * @default 'medium'
   */
  size?: 'xsmall' | 'small' | 'medium' | 'large';
  /**
   * Shows the key as pressed. Pass it from your own key handler, Keycap adds no key listeners.
   *
   * @default false
   */
  isPressed?: boolean;
  /**
   * Use `white` on dark surfaces such as a Tooltip. Same name as Button, Link and Spinner.
   *
   * @default 'default'
   */
  color?: 'default' | 'white';
} & TestID &
  StyledPropsBlade &
  DataAnalyticsAttribute;
```

#### KeyboardShortcut

```typescript
type KeyboardShortcutProps = {
  /**
   * Key names of the shortcut, in order. See the key names table.
   */
  keys: string[];
  /**
   * `auto` uses Mac labels on Apple devices and Windows labels everywhere else.
   *
   * @default 'auto'
   */
  platform?: 'auto' | 'mac' | 'windows';
  /**
   * Key names from `keys` to show as pressed. Pass them from your own key handler.
   *
   * @default []
   */
  pressedKeys?: string[];
  /**
   * @default 'medium'
   */
  size?: 'xsmall' | 'small' | 'medium' | 'large';
  /**
   * @default 'default'
   */
  color?: 'default' | 'white';
} & TestID &
  StyledPropsBlade &
  DataAnalyticsAttribute;
```

#### Key names

| Key name   | Mac      | Windows  | Spoken             |
| ---------- | -------- | -------- | ------------------ |
| `mod`      | ⌘        | Ctrl     | Command or Control |
| `alt`      | ⌥        | Alt      | Option or Alt      |
| `shift`    | ⇧        | Shift    | Shift              |
| `ctrl`     | ⌃        | Ctrl     | Control            |
| `enter`    | ↵        | Enter    | Enter              |
| `esc`      | Esc      | Esc      | Escape             |
| one letter | upper    | upper    | the letter         |
| any other  | as given | as given | as given           |

- Mac: all symbols, no separator. Example: ⇧ ⌘ Z.
- Windows: words, with a "+" between caps. Example: Ctrl + K.

## Look

- White key: `surface.background.gray.intense` fill, 1px `surface.border.gray.normal` border, 2px bottom edge, `border.radius.xsmall`.
- Mono label in the code font. `surface.text.gray.muted` at rest, `surface.text.gray.normal` when pressed.
- Pressed: the bottom edge goes to 1px and the top of the key moves down 1px. The key keeps its place in the layout. With reduced motion, only the label colour changes.
- Side padding equals the gap above the label glyph, so the gap looks the same on all sides. The label centres on the face, not on the box with its bottom edge.
- A single character gives a square key.
- `color="white"`: `interactive.background.staticWhite.faded` fill, `interactive.border.staticWhite.faded` border, `surface.text.staticWhite.muted` label at rest and `surface.text.staticWhite.normal` when pressed.

| Size   | Height | Label font size | Side padding |
| ------ | ------ | --------------- | ------------ |
| xsmall | 14px   | 25 (10px)       | spacing.1    |
| small  | 16px   | 50 (11px)       | spacing.1    |
| medium | 20px   | 75 (12px)       | spacing.2    |
| large  | 24px   | 200 (16px)      | spacing.2    |

## Examples

### Shortcut next to a label

```jsx
<Box display="flex" alignItems="center" gap="spacing.3">
  <Text>Search</Text>
  <KeyboardShortcut keys={['mod', 'k']} size="small" />
</Box>
```

### Show the keys the user presses

The product listens to keys and passes the pressed key names.

```jsx
const [pressedKeys, setPressedKeys] = React.useState([]);
// your keydown and keyup handlers update pressedKeys

<KeyboardShortcut keys={['mod', 'k']} pressedKeys={pressedKeys} />;
```

### On a dark surface

```jsx
<Box backgroundColor="popup.background.gray.intense" padding="spacing.3">
  <KeyboardShortcut keys={['mod', 'k']} size="small" color="white" />
</Box>
```

## Accessibility

- `Keycap` renders `<kbd>`.
- `KeyboardShortcut` renders an outer `<kbd>` with the keys inside it, as the HTML standard describes for key combos.
- The outer element has one spoken label for the whole combo, for example "Command K". The key symbols are hidden from screen readers. On web, the label is visually hidden text. On native, the outer view is one accessible element with an `accessibilityLabel`.
- The control that the shortcut triggers keeps its own `aria-keyshortcuts`. KeyboardShortcut does not set it.

## Platforms

- Web and native.
- Web, `platform="auto"`: the server and the first client render use Windows labels. After mount, Apple devices change to Mac labels. This prevents a hydration mismatch.
- Native, `platform="auto"`: iOS gets Mac labels, Android gets Windows labels.

## Decisions

| Decision         | Choice                                          | Rejected                                          | Reason                                                      |
| ---------------- | ----------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| Base look        | SideKick keycap with a white key and mono label | Flat fill, outline, one cap per combo             | Closest to today. The white key stands out on gray menus.   |
| Padding          | Side padding equals the gap above the glyph     | Fixed side padding                                | Fixed padding made the key look wider than tall.            |
| Pressed state    | Label goes from muted to full, key sinks 1px    | Blue accent fill                                  | Accent is too loud for a hint.                              |
| Who sets pressed | Product passes `isPressed` or `pressedKeys`     | Keycap listens to the keyboard                    | No key listeners inside Blade.                              |
| Structure        | Two components                                  | One component for a key or an array; combo only   | Each has one job. A product can place a single key in text. |
| Mac labels       | All symbols                                     | Words for Option, Shift, Control; tooltip per key | Matches macOS menus and keeps keys small.                   |
| Dark surfaces    | `color="white"`                                 | Auto from Tooltip; no variant                     | Works on any dark surface and follows Blade's name.         |
| Native           | Web and native                                  | Web only                                          | Blade norm.                                                 |

## Open Questions

- Tooltip `content` takes a string today, so a KeyboardShortcut cannot go inside a Tooltip yet. A later PR can let Tooltip take the shortcut and set `color="white"` by itself. It needs a Tooltip owner's sign-off.
- Figma component and link.
