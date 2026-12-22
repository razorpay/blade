## Component Name

RazorSenseSuccess

## Description

RazorSenseSuccess is RazorSense's success moment, as the RazorSense system made it: a glass orb rises into place with a white tick on it, then shrinks and fades as Blade's success badge pops in where it was, and the tick turns into the badge's check. Its optional `label` comes in under the badge as it pops in. It plays once when it mounts, then the badge (and label) stay. It ships next to RazorSense and follows Blade's color scheme.

## Important Constraints

- **Razorpay products only.** `RazorSenseSuccess` is not under Blade's MIT License. See the [Ray and RazorSense License](https://github.com/razorpay/blade/blob/master/packages/blade/LICENSE-RAY-RAZORSENSE.md).
- Web only: the orb draws with WebGL2. On React Native it throws.
- Light and dark follow `BladeProvider`'s color scheme; there is no color scheme prop. Each is its own tuning.
- In the layout it's the badge (80 x 80 px), and its label under it when it has one (20 px below, `spacing.6`, Blade's large heading, centred). The orb rises from below the badge, over what's there, and goes: leave it room, and don't clip its parent tightly.
- `label` is any text; without it, the badge alone. It's in its place from the start (nothing moves when it shows) and comes in 0.3 s after the badge starts to pop, fading in and rising 20 px over 0.5 s, never before the orb has become the badge.
- It plays once per mount, about 5 seconds, and calls `onComplete` at the end. Mount it again (a new `key`) to play it again.
- `orbSize` sets the orb's size once it has risen into place, as a factor of its tuned size; light and dark are each tuned their own. The orb still rises in as big as tuned, then settles to this size, and the white tick on it scales with it. The badge and its check stay Blade's 80 px. The dashboard's all-clear card uses 0.47. It's held between 0.4 and 1.5, and it's read as it starts playing.
- `playbackRate` plays the whole piece faster or slower, as a factor of its tuned pace (as `RazorSense`'s `playbackRate`): the orb, its tick, Blade's badge and its label, and with them `onSettle` and `onComplete`. The dashboard's all-clear card plays it at 1.725. It's held between 0.5 and 2 and read as it starts playing; with reduced motion nothing plays, so it doesn't apply.
- The badge and its check are Blade's own: the circle in `feedback.background.positive.subtle`, `CheckIcon` (xlarge) in `feedback.icon.positive.intense`.
- `showBadge={false}` leaves out Blade's badge, its check and the label: the orb rises, draws its white tick, then shrinks and fades out with its tick, and nothing is left. It keeps its 80 px place in the layout. A screen with its own badge (the dashboard's all-clear card: `showBadge={false}`, `orbSize={0.47}`) brings it in at `onSettle`. With no badge it's decorative: hidden from screen readers, so the screen's own badge or text says what succeeded. `onComplete` comes once the orb has gone (about 3.4 seconds).
- `onSettle` is called as the orb's white tick lands (about 2.2 seconds in, 0.4 seconds before Blade's badge pops in). Where the orb doesn't play (reduced motion, or it can't animate), `onSettle` is called at once.
- The orb's GPU context and memory go as soon as the orb is gone (about 3.4 seconds in); the badge stays as plain HTML.
- When it can't animate (no WebGL2, a GPU that only draws on the CPU, its engine failing to load, or no first frame within a moment) it calls `onError` and the badge pops in with its check (and its label after it), with no orb: a success never waits on a GPU. With `showBadge={false}` it calls `onSettle` and `onComplete` at once instead.
- With reduced motion on it shows the badge with its check, and its label, at once and calls `onSettle` and `onComplete`. With `showBadge={false}` it shows nothing and calls them at once, so the screen's own badge shows straight away.
- Screen readers see the badge as an image labelled by `accessibilityLabel` (default "Success"); the label is read as text. As the badge pops in, the label (or `accessibilityLabel`, without one) is announced politely.
- The engine and the orb's data load on demand (a dynamic import) the first time it renders.
- Its `ref`, `className` and `style` go to its root element (web).

## TypeScript Types

The following types represent the props that the RazorSenseSuccess component accepts.

```ts
type RazorSenseSuccessProps = {
  /**
   * Text under the badge (Blade's large heading), coming in as the badge pops in; any text. Without it, the badge alone. Ignored
   * with `showBadge={false}`.
   */
  label?: string;
  /**
   * What screen readers announce: the badge is exposed as an image with this name. As the badge pops in, its `label` (or this,
   * without one) is announced politely. With `showBadge={false}` it's decorative (hidden from screen readers): the screen's own
   * badge says what succeeded.
   * @default 'Success'
   */
  accessibilityLabel?: string;
  /**
   * Whether it ends on Blade's success badge. With `false` there's no badge, check or label of its own: the orb rises, draws its
   * white tick, then shrinks and fades out with its tick, and nothing is left (a screen with its own badge, such as a card, brings
   * it in at `onSettle`). It keeps its 80 px place in the layout, where the badge would be. `orbSize` still applies.
   * @default true
   */
  showBadge?: boolean;
  /**
   * Called once the orb's white tick has landed (about 2.2 seconds in, at `playbackRate` 1), as Blade's badge is about to pop in: a screen
   * bringing in its own badge (`showBadge={false}`) starts it here. Where the orb doesn't play (reduced motion, or it can't animate),
   * called at once.
   */
  onSettle?: () => void;
  /**
   * Called once it has played out (about 5 seconds at `playbackRate` 1: the orb rises, Blade's success badge pops in where it is, its tick
   * turns into the badge's check and its label comes in). The badge and label stay. With `showBadge={false}`, once the orb has gone
   * (about 3.4 seconds), and at once where the orb doesn't play. It plays once per mount: mount it again, with a new `key`, to play
   * it again.
   */
  onComplete?: () => void;
  /**
   * The orb's size once it has risen into place, x its tuned size (light and dark are each tuned their own): it still rises in as
   * big as tuned and settles to this, the white tick over it with it. A card where the orb sits under a smaller badge uses less: the
   * dashboard's all-clear card uses 0.47. Held between 0.4 and 1.5. Read as it starts playing.
   * @default 1
   */
  orbSize?: number;
  /**
   * How fast the whole piece plays, x its tuned pace (1 normal, 0.5 half speed, 2 double), as `RazorSense`'s `playbackRate` and the
   * web's `Animation.playbackRate`: the orb's rise, its tick, Blade's badge and its label, and with them `onSettle` and `onComplete`
   * (at 2, each comes in half the time). The dashboard's all-clear card plays it at 1.725. Held between 0.5 and 2. Read as it starts
   * playing. With reduced motion nothing plays, so it doesn't apply.
   * @default 1
   */
  playbackRate?: number;
  /**
   * Holds the orb, and with it the badge, its label, `onSettle` and `onComplete`: they come when it plays again. Where the orb can't
   * play, the badge that pops in alone is held the same way. With reduced motion, or with no badge where the orb can't play, nothing
   * plays: `onSettle` and `onComplete` come at once, so a screen can show its own badge.
   * @default false
   */
  isPaused?: boolean;
  /**
   * Called once its orb is showing: its first frame drawn on the GPU. Not called when it can't animate or with reduced motion:
   * then the badge shows alone (with `showBadge={false}`, nothing shows).
   * Called once per mount: not again after a colour-scheme change (the orb plays once).
   */
  onLoad?: () => void;
  /**
   * Called when it can't animate: no WebGL2, a GPU that only draws on the CPU (a software renderer), its engine failed to load, its
   * first frame didn't come, or the browser took its GPU context back. Blade's success badge and its check pop in alone instead.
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
  testID?: string;
};
```

## Usage Guidelines

**Do**

- Show it where a success badge belongs, at the moment something succeeds: a payment received, a setup finished.
- Give it its message as `label`, so the text comes in with the badge, not before.
- Where the screen has its own badge (a card), use `showBadge={false}` and bring that badge in at `onSettle`.
- Mount it again (a new `key`) to play it again.

**Don't**

- Don't use it for a step that isn't done yet; it ends on a success badge.
- Don't put it in a small clipped box: the orb rises from well below the badge.
- Don't use it on React Native; it's web only.

## Example

### A payment received

The orb rises and turns into the badge above the message.

```jsx
import React from 'react';
import { Box, Text, RazorSenseSuccess } from '@razorpay/blade/components';

const PaymentReceived = ({ amount }) => (
  <Box display="flex" flexDirection="column" alignItems="center" gap="spacing.5">
    <RazorSenseSuccess label="Payment received" />
    <Text color="surface.text.gray.muted">{amount} is on its way to your account.</Text>
  </Box>
);

export default PaymentReceived;
```

### A card with its own badge

The orb plays at the card's size with no badge of its own; the card's badge comes in as the orb's tick lands.

```jsx
import React, { useState } from 'react';
import { Box, CheckIcon, RazorSenseSuccess } from '@razorpay/blade/components';

const AllClear = () => {
  const [isSettled, setIsSettled] = useState(false);
  return (
    <Box position="relative" width="80px" height="80px">
      <RazorSenseSuccess
        showBadge={false}
        orbSize={0.47}
        playbackRate={1.725}
        onSettle={() => setIsSettled(true)}
      />
      {isSettled ? (
        <Box
          position="absolute"
          top="spacing.4"
          left="spacing.4"
          width="56px"
          height="56px"
          borderRadius="max"
          backgroundColor="feedback.background.positive.subtle"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <CheckIcon size="large" color="feedback.icon.positive.intense" />
        </Box>
      ) : null}
    </Box>
  );
};

export default AllClear;
```
