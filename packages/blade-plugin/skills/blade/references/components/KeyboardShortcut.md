## Component Name

KeyboardShortcut

## Description

KeyboardShortcut shows a combo of keys as keycaps (white keys with a light translucent border), with Mac or Windows labels. For example `keys={['mod', 'k']}` shows ⌘ K on Mac and Ctrl + K on Windows, and screen readers hear "Command K" or "Control K". With `platform="auto"` it picks Mac labels on Apple devices (iOS on native) and Windows labels everywhere else (Android on native). Use it in menus, tooltips, search fields and help text to show the shortcut for an action.

## Important Constraints

- `keys` is required

## TypeScript Types

The following types represent the props that the KeyboardShortcut component accepts.

```typescript
type KeyboardShortcutProps = {
  /**
   * Key names of the shortcut.
   *
   * `mod`, `alt`, `shift`, `ctrl`, `enter`, `esc`, `delete`, `backspace`, `tab`, `up`, `down`,
   * `left` and `right` render as the platform's label (for example `mod` is ⌘ on Mac and Ctrl on Windows).
   * Any other string renders as given.
   *
   * Modifiers show first, in the OS order: ⌃ ⌥ ⇧ ⌘ on Mac, Ctrl Alt Shift on Windows.
   * Other keys keep the order given.
   *
   * @example ['mod', 'k']
   */
  keys: string[];
  /**
   * Sets which labels to use. `auto` uses Mac labels on Apple devices and Windows labels everywhere else.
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
   * Sets the size of each key.
   *
   * @default 'medium'
   */
  size?: 'xsmall' | 'small' | 'medium' | 'large';
  /**
   * Use `white` on dark surfaces such as a Tooltip.
   *
   * @default 'default'
   */
  color?: 'default' | 'white';
} & TestID &
  StyledPropsBlade &
  DataAnalyticsAttribute;
```

Key names, Mac or Windows: `mod` (⌘ or Ctrl), `alt` (⌥ or Alt), `shift` (⇧ or Shift), `ctrl` (⌃ or Ctrl), `enter` (↵ or Enter), `esc` (Esc), `delete` (Del), `backspace` (⌫ or Backspace), `tab` (Tab), `up` `down` `left` `right` (↑ ↓ ← →). A single letter shows in upper case. Any other string shows as given.

Modifiers always show first in the OS order, whatever order you pass: ⌃ ⌥ ⇧ ⌘ on Mac, Ctrl + Alt + Shift on Windows. On Windows, `mod` and `ctrl` are the same key, so Ctrl shows once. The spoken label follows the same order.

## Usage Guidelines

**Do**

- Use `mod` for the main modifier, so Mac users see ⌘ and Windows users see Ctrl.
- Keep the default `platform="auto"`. Set `mac` or `windows` only to show a fixed platform, for example in docs.
- Pass `pressedKeys` from your own key handlers when the UI reacts to the keys.
- Use `color="white"` on dark surfaces.
- Put `aria-keyshortcuts` on the control that the shortcut triggers.

**Don't**

- Don't write platform labels such as `'⌘'`, `'Ctrl'` or `'↑'` into `keys`. Use the key names.
- Don't use one KeyboardShortcut for a key sequence, such as G then H. It shows the keys as one combo.
- Don't use `KeyboardShortcut` for one key in running text. Use `Keycap`.
- Don't use it as a button. It is not interactive and adds no key listeners.

## Example

Shortcut next to a label, with pressed keys from the product's own handler.

```tsx
import React from 'react';
import { KeyboardShortcut, Text, Box } from '@razorpay/blade/components';

const KeyboardShortcutExample = () => {
  const [pressedKeys, setPressedKeys] = React.useState<string[]>([]);

  React.useEffect(() => {
    const getKeyName = (event: KeyboardEvent) =>
      event.key === 'Meta' || event.key === 'Control' ? 'mod' : event.key.toLowerCase();
    const onKeyDown = (event: KeyboardEvent) =>
      setPressedKeys((keys) => [
        ...keys.filter((key) => key !== getKeyName(event)),
        getKeyName(event),
      ]);
    const onKeyUp = (event: KeyboardEvent) =>
      setPressedKeys((keys) => keys.filter((key) => key !== getKeyName(event)));
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  return (
    <Box display="flex" flexDirection="column" gap="spacing.4">
      <Box display="flex" alignItems="center" gap="spacing.3">
        <Text>Search</Text>
        <KeyboardShortcut keys={['mod', 'k']} pressedKeys={pressedKeys} size="small" />
      </Box>
      <Box display="flex" alignItems="center" gap="spacing.3">
        <Text>Redo</Text>
        <KeyboardShortcut keys={['mod', 'shift', 'z']} size="small" />
      </Box>
    </Box>
  );
};

export default KeyboardShortcutExample;
```

### On a dark surface

```tsx
import { KeyboardShortcut } from '@razorpay/blade/components';

const DarkSurfaceExample = () => (
  <KeyboardShortcut keys={['mod', 'k']} size="small" color="white" />
);

export default DarkSurfaceExample;
```
