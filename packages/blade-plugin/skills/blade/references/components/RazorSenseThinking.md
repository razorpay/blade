## Component Name

RazorSenseThinking

## Description

RazorSenseThinking is RazorSense thinking in a chat: its blue thinking label, with a shimmer running through it, and the glow looping round it, behind it and past its edges. Inside `RazorSenseChat` it marks where thinking plays, so that when the answer is in, it surges down into the `RazorSenseBottomWave` under the chat input. It ships next to RazorSense and follows Blade's color scheme.

## Important Constraints

- **Razorpay products only.** `RazorSenseThinking` is not under Blade's MIT License. See the [Ray and RazorSense License](https://github.com/razorpay/blade/blob/master/packages/blade/LICENSE-RAY-RAZORSENSE.md).
- Inside a `RazorSenseChat`, its `scale`, `isPaused`, `onLoad` and `onError` are ignored (the chat's apply, and it warns in development); each says so in its own doc.
- Web only: it draws with WebGL2. On React Native it throws.
- Light and dark follow `BladeProvider`'s color scheme; there is no color scheme prop.
- Its `children` is the label text (default "Thinking…"), shown as one label: an array passed as its child is joined, not rolled. To roll from one label to the next, pass `texts`. Put it where the assistant's reply will go; the glow plays from just before the label and out across the row, past its box (without growing the page).
- On its own, it always thinks; there's no state prop. In a chat, the chat thinks while it's shown and draws its glow; when it goes, the thinking surges down to the chat input.
- Inside `RazorSenseChat` its own `scale`, `isPaused`, `onLoad` and `onError` don't apply: set them on `RazorSenseChat`. In development it warns when they're set there.
- When it can't animate (no WebGL2, a GPU that only draws on the CPU such as a remote desktop or a VM, its engine failing to load, or frames under 20 a second for 3 seconds even at its lowest step) it shows a still frame of itself instead and calls `onError`. The page keeps its frame rate. Too slow counts for the whole page: once one RazorSense 2.0 animation is too slow, every one on the page shows its still, including ones mounted later, until the page reloads. Each still is its own small module, downloaded only then.
- With reduced motion on, the label's shimmer stops and the glow shows only its still, with no GPU context.
- `scale` is held between 0.75 and 1.25. It pauses off-screen.
- The glow is decorative: hidden from screen readers. The label is read as text.
- Its `ref`, `className` and `style` go to its root element (web).

## TypeScript Types

The following types represent the props that the RazorSenseThinking component accepts.

```ts
type RazorSenseThinkingProps = {
  /**
   * What it's doing, shown as flow 9's thinking label: blue, with a shimmer running through it (held still with reduced motion,
   * and paused with `isPaused`). Text only (the shimmer paints the text itself), as Button's children: `Searching {count}
   * settlements…` is fine. Its pieces are joined into one label, an array included (`{['Searching…', 'Reading…']}` shows
   * "Searching…Reading…"): to roll from one label to the next, pass `texts`.
   * @default 'Thinking…'
   */
  children?: string | number | (string | number)[];
  /**
   * Several labels, rolling from one to the next (as `RollingText`'s `texts`, and `ChatMessage`'s `loadingText` as an array).
   * Given, they're shown instead of `children` (pass one or the other: both, it warns in development).
   */
  texts?: string[];
  /**
   * Holds the animation where it is.
   * @default false
   */
  isPaused?: boolean;
  /**
   * The whole effect bigger or smaller, bands included. Held between 0.75 and 1.25.
   * @default 1
   */
  scale?: number;
  /**
   * Called once it's showing: its first frame drawn on the GPU, or, with reduced motion, its still.
   * It's called again each time it shows a new first frame: after a colour-scheme change too, as today's RazorSense is.
   */
  onLoad?: () => void;
  /**
   * Called when it can't animate: no WebGL2, a GPU that only draws on the CPU (a software renderer), its engine failed to
   * load, its frames are too slow on this device even at its lowest step (under 20 a second for 3 seconds, counted after its
   * first 2), or the browser took its GPU context back. It shows its still frame instead. Too slow counts for the whole page:
   * once one RazorSense 2.0 animation finds that, every one on the page shows its still, including ones mounted later, until
   * the page reloads, on purpose: a device too slow at the lowest step stays too slow, and trying again would make a new GPU
   * context and its programs, and bring the stutter back. Before that, the page starts at its device's level (a known weak GPU a step or two down) and steps down
   * page-wide while it can't keep up (under 45 a second): every other frame, then fewer pixels too (its canvas at 0.75, then 0.5
   * of a CSS px, scaled up by the browser); once frames hold again, it steps back up (after three step ups that
   * don't hold, it stays down).
   */
  onError?: (error: Error) => void;
  /**
   * A class name for its root element (web).
   */
  className?: string;
  /**
   * Inline styles for its root element (web), merged over its own.
   */
  style?: React.CSSProperties;
} & TestID;
```

## Usage Guidelines

**Do**

- Show it where the reply will appear while the answer is worked out, and swap it for the reply once it's in.
- Use it inside `RazorSenseChat` with a `RazorSenseBottomWave`, so thinking surges into the bottom wave when the answer arrives.

**Don't**

- Don't put long text in it; it's a one-line status label.
- Don't use it on React Native; it's web only.

## Example

### A thinking row

```jsx
import React from 'react';
import { Box, RazorSenseThinking } from '@razorpay/blade/components';

const ThinkingRow = () => (
  <Box paddingY="spacing.4">
    <RazorSenseThinking>Searching your settlements…</RazorSenseThinking>
  </Box>
);

export default ThinkingRow;
```
