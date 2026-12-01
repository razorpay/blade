## Component Name

Shimmer

## Description

Shimmer is a motion preset that sweeps a light band across Blade text to draw the eye to it, like a nudge link that appears after a user action. It paints only the letters of every Blade text inside it (`Text`, `Heading`, `Link`, `Amount`, and the labels of components like `Badge` or `Button`); icons, borders and backgrounds stay still. All text inside one Shimmer shares a single band, so text split into pieces sweeps as one. Shimmer renders no element of its own, so it does not change layout. On React Native the text pulses (dims and recovers) with the same timing, because native text cannot clip a gradient.

## TypeScript Types

These types define the props that the Shimmer component accepts.

```typescript
type ShimmerProps = {
  /**
   * Blade text components to shimmer, like `Text`, `Heading` or `Link`.
   * Every Blade text inside the subtree shimmers. Icons, borders and backgrounds stay still.
   * All of them share one band, so text split into pieces (like `Amount`) sweeps as one.
   */
  children: React.ReactNode;

  /**
   * Turns the shimmer on or off. Switching it from `false` to `true` plays it again.
   *
   * @default true
   */
  isActive?: boolean;

  /**
   * When the shimmer starts playing.
   *
   * - `mount`: as soon as the text renders
   * - `in-view`: when the text scrolls into view (plays like `mount` on React Native)
   *
   * @default ['mount']
   */
  motionTriggers?: ('mount' | 'in-view')[];

  /**
   * How many times the light band sweeps across. Keep it finite for nudges.
   * Use `'infinite'` only for loading states, like "Thinking…".
   *
   * @default 2
   */
  repeat?: number | 'infinite';

  /**
   * Wait before the first sweep, as a motion delay token.
   *
   * @default 'gentle'
   */
  delay?: '2xquick' | 'xquick' | 'moderate' | 'gentle' | 'xgentle' | 'long' | 'xlong' | '2xlong';

  /**
   * How long one sweep takes, as a motion duration token. Each sweep is followed by a pause of the same length.
   *
   * - `gentle` (480ms): quick glint, for small text like a badge
   * - `xgentle` (640ms): links and nudges
   * - `2xgentle` (960ms): slow and calm, for large text or loading states
   *
   * @default 'xgentle'
   */
  duration?: 'gentle' | 'xgentle' | '2xgentle';
};
```

## Usage Guidelines

**Do**

- Use `Shimmer` to draw attention to one short piece of text that just appeared, like a nudge link ("Big amount? Collect in instalments").
- Wrap only the text you want to shimmer. Wrapping a `Card` shimmers every line of text inside it.
- Keep `repeat` finite (the default is 2) for nudges, so the motion stops on its own.
- Use `repeat="infinite"` only for loading text that disappears when the work is done, like "Thinking…".
- Use `motionTriggers={['in-view']}` when the text may start below the fold.
- Use `isActive` to replay it, for example when the value that caused the nudge changes.

**Don't**

- Don't use `Shimmer` as a loading placeholder for missing content. Use `Skeleton` instead.
- Don't shimmer several things on one screen at the same time; it stops being a nudge.
- Don't use it for entry or exit animations. Use `Fade`, `Move` or `Slide`, and wrap the text in `Shimmer` inside them if needed.
- Don't expect it to shimmer non-Blade text (plain HTML elements) or the value typed into an input. Only text drawn by Blade typography is painted.
- Don't rely on it for meaning. Users who turn on reduced motion see plain text.

## Example

### Instalments Nudge

This example shows a link that appears once the amount is large enough and shimmers twice to catch the eye.

```tsx
import { useState } from 'react';
import { Shimmer, Link, TextInput, Box, ArrowRightIcon } from '@razorpay/blade/components';

function InstalmentsNudgeExample() {
  const [amount, setAmount] = useState('');
  const isBigAmount = Number(amount) >= 10000;

  return (
    <Box display="flex" flexDirection="column" gap="spacing.2" maxWidth="320px">
      <TextInput
        label="Amount requested"
        prefix="INR"
        value={amount}
        onChange={({ value }) => setAmount(value ?? '')}
      />
      {isBigAmount ? (
        <Shimmer>
          <Link href="#" size="small" icon={ArrowRightIcon} iconPosition="right">
            Big amount? Collect in instalments
          </Link>
        </Shimmer>
      ) : null}
    </Box>
  );
}
```

### Speed, Repeat and Scroll Trigger

This example shows a slower sweep that waits until the text scrolls into view, and a loading label that keeps shimmering until the work is done.

```tsx
import { Shimmer, Heading, Text, Box } from '@razorpay/blade/components';

function ShimmerOptionsExample({ isThinking }: { isThinking: boolean }) {
  return (
    <Box display="flex" flexDirection="column" gap="spacing.5">
      <Shimmer motionTriggers={['in-view']} duration="2xgentle">
        <Heading size="large">Settlements are now instant</Heading>
      </Shimmer>
      {isThinking ? (
        <Shimmer repeat="infinite" delay="2xquick">
          <Text color="surface.text.gray.muted">Thinking…</Text>
        </Shimmer>
      ) : null}
    </Box>
  );
}
```
