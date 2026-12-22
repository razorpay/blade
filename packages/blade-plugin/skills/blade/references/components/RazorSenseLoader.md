## Component Name

RazorSenseLoader

## Description

RazorSenseLoader is RazorSense's loading splash: the Razorpay glyph loops while the page loads; once it's ready, the glyph finishes its loop, grows, and everything fades to the plain background as designed, then `onComplete` is called. It ships next to RazorSense and follows Blade's color scheme.

## Important Constraints

- **Razorpay products only.** `RazorSenseLoader` is not under Blade's MIT License. See the [Ray and RazorSense License](https://github.com/razorpay/blade/blob/master/packages/blade/LICENSE-RAY-RAZORSENSE.md).
- Web only: it draws with WebGL2. On React Native it throws.
- Light and dark follow `BladeProvider`'s color scheme; there is no color scheme prop.
- It fills its box, cropping the comp's edges to cover it: give it a sized container, such as a fixed full-screen `Box`.
- Once `isLoading` turns false it plays out at its own pace: the rest of the glyph's pass, then about 4 seconds of growing and fading (3.5 to 8 seconds in all). If the page is ready before the splash has drawn anything, `onComplete` is called straight away. In a hidden tab or a `display: none` box it still completes, a second after the splash would have ended.
- When it can't animate (no WebGL2, a GPU that only draws on the CPU such as a remote desktop or a VM, its engine failing to load, or frames under 20 a second for 3 seconds even at its lowest step) it shows a still frame of itself instead and calls `onError`. The page keeps its frame rate. Too slow counts for the whole page: once one RazorSense 2.0 animation is too slow, every one on the page shows its still, including ones mounted later, until the page reloads. Each still is its own small module, downloaded only then. The splash's still is the glyph, which fades out once `isLoading` turns false.
- With reduced motion on it shows the glyph still while loading (a still of its own, with no GPU context), then completes as soon as `isLoading` turns false.
- `scale` is held between 0.75 and 1.25; a value outside that range is held at the nearest end, with a warning in development.
- Screen readers see it as a progress bar labelled by `accessibilityLabel` (default "Loading"), as `Spinner` is; it's hidden from them once it completes.
- `isPaused` only holds it while loading: once `isLoading` turns false it always plays out and calls `onComplete`.
- The engine and the splash's data load on demand (a dynamic import) the first time it renders.
- Its `ref`, `className` and `style` go to its root element (web).

## TypeScript Types

The following types represent the props that the RazorSenseLoader component accepts.

```ts
type RazorSenseLoaderProps = {
  /**
   * While true, the Razorpay glyph keeps looping. Set it to false when the page is ready: the glyph finishes the pass it's on,
   * grows, and everything fades to the plain background, as designed (3.5 to 8 seconds); then `onComplete` is called. If it
   * turns false before the splash has started drawing (its engine still loading), `onComplete` is called straight away.
   * It plays once per mount: once it's done, setting it back to true doesn't start it again (mount it again, with a new `key`,
   * to show the splash again).
   * @default true
   */
  isLoading?: boolean;
  /**
   * Holds the animation where it is while loading. Once `isLoading` turns false the splash always plays out and calls
   * `onComplete`, so a pause never holds the page up.
   * @default false
   */
  isPaused?: boolean;
  /**
   * The splash bigger or smaller inside its box (the glyph and everything round it). Held between 0.75 and 1.25.
   * @default 1
   */
  scale?: number;
  /**
   * What screen readers announce: the splash is exposed as a progress bar, as Spinner is.
   * @default 'Loading'
   */
  accessibilityLabel?: string;
  /**
   * Called once the splash has faded out completely (after `isLoading` turns false), so the page can take its place. From then
   * on it's invisible and lets clicks through, even if it stays mounted; unmount it here. To show the splash again, mount it
   * again (a new `key`).
   */
  onComplete?: () => void;
  /**
   * Width of the splash. It fills its box and crops the comp's edges to cover it.
   * @default '100%'
   */
  width?: string | number;
  /**
   * Height of the splash.
   * @default '100%'
   */
  height?: string | number;
  /**
   * Called once the splash's animation starts drawing (its engine loaded and running on the GPU), or, with reduced motion, once
   * its still shows. Not the page being ready:
   * that's `isLoading` turning false, and the splash being gone is `onComplete`.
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

- Show `RazorSenseLoader` full screen while the app's first data loads, and set `isLoading` to `false` the moment it's ready.
- Remove the splash in `onComplete`, after it has faded out, so the page never pops in under a half-faded splash. (Left mounted, it's invisible and lets clicks through; to show it again, mount it again.)
- Let the theme decide light or dark by rendering it inside `BladeProvider`.

**Don't**

- Don't use it as an inline spinner for a section or a button; use `Spinner` for that.
- Don't unmount it the moment loading ends; it finishes its loop, grows and fades first.
- Don't use it on React Native; it's web only.

## Example

### Full-screen splash handing over to the page

The splash covers the page while it loads, then fades out and removes itself.

```jsx
import React from 'react';
import { Box, RazorSenseLoader } from '@razorpay/blade/components';

const App = ({ isDataReady, children }) => {
  const [isSplashDone, setIsSplashDone] = React.useState(false);
  return (
    <>
      {children}
      {isSplashDone ? null : (
        <Box
          position="fixed"
          top="spacing.0"
          left="spacing.0"
          width="100%"
          height="100%"
          zIndex={1000}
        >
          <RazorSenseLoader isLoading={!isDataReady} onComplete={() => setIsSplashDone(true)} />
        </Box>
      )}
    </>
  );
};

export default App;
```
