## Component Name

Keycap

## Description

Keycap shows one keyboard key, for example `K` or `Esc`, as a small white key with a light translucent border and a mono label. It renders a `<kbd>` on web and works on React Native. Key symbols (⌘ ⇧ ⌥ ⌃ ↵ ⌫ ↑ ↓ ← →) draw in the system font, and each label is centred optically on the key. Use it to name a single key inside text or next to a label. For a combo of keys with Mac and Windows labels, use `KeyboardShortcut`.

## Important Constraints

- `children` is required and must be a non-empty string

## TypeScript Types

The following types represent the props that the Keycap component accepts.

```typescript
type KeycapProps = {
  /**
   * The label on the key. For example `K` or `Esc`.
   */
  children: string;
  /**
   * Sets the size of the key. Heights are 14, 16, 20 and 24px.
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
   * Use `white` on dark surfaces such as a Tooltip.
   *
   * @default 'default'
   */
  color?: 'default' | 'white';
} & TestID &
  StyledPropsBlade &
  DataAnalyticsAttribute;
```

## Usage Guidelines

**Do**

- Use `Keycap` for one key inside text, for example "Press Esc to close".
- Pass `isPressed` from your own keydown and keyup handlers when the UI reacts to the key.
- Use `color="white"` on dark surfaces.
- Pass modifier symbols as plain characters, for example `<Keycap>⌘</Keycap>`. Keycap draws them in the system font and centres them.
- Match `size` to the text next to it: `small` or `xsmall` beside small text, `medium` beside body text.

**Don't**

- Don't build a combo from several `Keycap`s. Use `KeyboardShortcut`, which handles Mac and Windows labels and the spoken label.
- Don't use `Keycap` for status or metadata. Use `Badge`.
- Don't use `Keycap` as a button. It is not interactive.
- Don't put `aria-keyshortcuts` on the Keycap. Put it on the control that the key triggers.

## Example

Keys inside text, at rest, pressed, and on a dark surface.

```tsx
import React from 'react';
import { Keycap, Text, Box } from '@razorpay/blade/components';

const KeycapExample = () => {
  const [isEscPressed, setIsEscPressed] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setIsEscPressed(true);
    const onKeyUp = (event: KeyboardEvent) => event.key === 'Escape' && setIsEscPressed(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  return (
    <Box display="flex" flexDirection="column" gap="spacing.4">
      <Text>
        Press <Keycap isPressed={isEscPressed}>Esc</Keycap> to close
      </Text>
      <Text size="small">
        Press <Keycap size="small">Enter</Keycap> to send
      </Text>
    </Box>
  );
};

export default KeycapExample;
```
