## Component Name

RazorSense

## Description

RazorSense is Razorpay's AI glass, drawn with RazorSense 2.0 (the same engine as `RazorSenseBackground`, `RazorSenseThinking` and `RazorSenseSuccess`). Its props and presets are the ones it has always had. What each preset draws:

- `default` (or no preset): `RazorSenseBackground`'s look, filling the box.
- `zoomed`: the 2.0 thinking glow when the box is a thinking band (at most 320 px tall and at least twice as wide as tall, such as an 800 x 250 box behind a loading message). In a bigger box it draws `RazorSenseBackground`'s look.
- `circleSlideUp`: `RazorSenseSuccess`'s orb on its own, with no badge or check. It rises to where the screen's success tick goes (across the middle, 45% down the video it used to cover) and hands over to it. `onLoad` comes at its first frame, as today, and the orb hands over about 1 s later, as today's circle did (its rise plays about 2.3x as fast as `RazorSenseSuccess`'s own), so screens keep their timing. Its size goes with its box, as today's circle's did with the video cover-fitted to the box: its tuned size in a 500 x 800 box, smaller in a smaller box and bigger in a bigger one (0.5x to 1.5x). A screen can set the orb's size itself with `orbSize` (as `RazorSenseSuccess`'s: 1 is its approved size, held between 0.4 and 1.5); the other presets ignore it.
- `bottomWave`: `RazorSenseBottomWave`'s wave, in the box. It settles under the chat input the screen lays over the box (the one overlapping it most) and pulses as someone types in any input, textarea or editable element over it. With no input over the box, it settles in the box's middle and drifts. No new prop: the screen changes nothing.
- `rippleWave`: Ray's Dash film from `RayLoader`, held. Ray (48 px wide, as on the dashboard) charges, dashes and holds the dash in the middle of the box for as long as it's shown, with no finish. With reduced motion it shows a still of the film and loads nothing else. It draws Ray, so don't lay a Ray mark (such as a `RazorSenseGradient` icon) over it, or he shows twice. In development, as it mounts, it warns once with the names of the props it was given that set nothing now (today's glass, shader and video props, `assetsPath`, `orbSize`), so a screen can drop them; production stays silent.

`preloadRazorSenseAssets()` preloads the 2.0 engine for its presets, and Ray's director and Dash film for `rippleWave`. Nothing comes from the CDN, so its `assetsPath` is accepted and ignored.

## Important Constraints

- For every preset, only `width`, `height`, `className`, `style`, `ref`, `paused`, `onLoad` and `onError` take effect, and `orbSize` for `circleSlideUp`. The props that set up the old shader and video (`startTime`, `endTime`, `zoom`, `panX`, `panY`, `edgeFeather`, the gradient maps, `backgroundColor`, the colorama, displacement, light and color-correction settings) are accepted and ignored, with no warnings except on `rippleWave`, which names them in a warning in development.
- `zoomed` picks the thinking glow or the background once, from its box when it mounts. A box that changes size later doesn't switch it.
- `paused` holds it on a still frame. `zoomed` animates unless `paused` is set. `default` paused from when it mounts shows its still (the same frame) and draws nothing on the GPU until `paused` turns false.
- It inherits 2.0's behaviour on every device. It steps down on a weak device, shows a still where it can't animate (calling `onError`), shows a still under reduced motion, and frees its GPU memory off screen. `circleSlideUp` where it can't animate calls `onError`, then `onLoad` at once, so a screen waiting on `onLoad` still shows its tick. Under reduced motion it calls `onLoad` at once with no `onError`: reduced motion is the reader's setting, not a failure, and no RazorSense calls `onError` for it.
- The component only works on **web**.
- For new work, prefer the 2.0 components themselves: `RazorSenseBackground`, `RazorSenseThinking` / `RazorSenseChat`, `RazorSenseBottomWave` and `RazorSenseSuccess`. Their `isPaused` is RazorSense's `paused` (Blade's `is` prefix).

## TypeScript Types

The following types represent the props that the RazorSense component accepts.

```typescript
type RazorSensePreset = 'default' | 'zoomed' | 'bottomWave' | 'rippleWave' | 'circleSlideUp';

type RazorSenseProps = {
  /** CSS width (default: '100%') */
  width?: string | number;
  /** CSS height (default: '100%') */
  height?: string | number;
  /**
   * Named preset that provides a base configuration.
   * Any explicit props override the preset values.
   * - 'default'       — RazorSenseBackground's look (same as not passing a preset)
   * - 'zoomed'        — the 2.0 thinking glow in a thinking band (≤ 320 px tall, ≥ 2x as wide); RazorSenseBackground's look in a bigger box
   * - 'bottomWave'    — RazorSenseBottomWave's wave, under the chat input laid over the box, pulsing as it's typed in
   * - 'rippleWave'    — Ray's Dash film from RayLoader, held (he charges, dashes and holds the dash)
   * - 'circleSlideUp' — RazorSenseSuccess's orb alone, handing over to the screen's own tick
   */
  preset?: RazorSensePreset;
  /** Base CDN path for loading default assets (accepted and ignored: no preset loads from the CDN) */
  assetsPath?: string;

  // --- Asset Customization ---
  /** URL to a static image to use as the base texture instead of video */
  imageSrc?: string;
  /** URL to the gradient map image for colorama effect */
  gradientMapSrc?: string;
  /** URL to a second gradient map for cross-fading via gradientMapBlend */
  gradientMap2Src?: string;
  /** Canvas element for runtime gradient map hot-swap without reinitializing WebGL */
  gradientMapCanvas?: HTMLCanvasElement | null;

  // --- Playback ---
  /** Holds it still (default: false). With RazorSense 2.0's presets, on its first frame (`onLoad` comes as it shows; `default` paused from its mount shows that frame as its still, with no GPU memory, till it plays); `zoomed` animates unless this is set */
  paused?: boolean;
  /** Video start time in seconds (default: 0) */
  startTime?: number;
  /** Video end time in seconds (default: 14) */
  endTime?: number;
  /** Video playback rate multiplier (default: 1.0) */
  playbackRate?: number;
  /** Animate light effect independently of video (default: false) */
  animateLightIndependently?: boolean;

  // --- Effect Toggles ---
  /** Enable displacement effect (default: true) */
  enableDisplacement?: boolean;
  /** Enable colorama effect (default: true) */
  enableColorama?: boolean;
  /** Enable bloom effect (default: true) */
  enableBloom?: boolean;
  /** Enable light sweep effect (default: true) */
  enableLightSweep?: boolean;
  /** Toggle center element (default: true) */
  enableCenterElement?: boolean;

  // --- Zoom & Pan ---
  /** Zoom level — 1.0 = normal, 2.0 = 2x zoom (default: 1.0) */
  zoom?: number;
  /** Horizontal pan offset -1 to 1 (default: 0.0) */
  panX?: number;
  /** Vertical pan offset -1 to 1 (default: 0.0) */
  panY?: number;
  /** Per-side edge feathering [top, right, bottom, left] (default: [0,0,0,0]) */
  edgeFeather?: [number, number, number, number];

  // --- Colorama ---
  /** Input range min (default: 0.0) */
  inputMin?: number;
  /** Input range max (default: 1.0) */
  inputMax?: number;
  /** Gamma curve: <1 = brights, >1 = darks (default: 1.05) */
  modifyGamma?: number;
  /** 0 = off, >0 = number of discrete posterization steps (default: 0.0) */
  posterizeLevels?: number;
  /** Stretch/compress the gradient index (default: 1.0) */
  cycleRepetitions?: number;
  /** Static phase offset (default: 0.0) */
  phaseShift?: number;
  /** Cycling animation speed (default: 0.0) */
  cycleSpeed?: number;
  /** false = clamp, true = wrap/fract (default: false) */
  wrapMode?: boolean;
  /** false = normal, true = reverse gradient (default: true) */
  reverse?: boolean;
  /** 0 = full effect, 1 = original (default: 0.0) */
  blendWithOriginal?: number;
  /** Cross-fade between gradientMapSrc and gradientMap2Src (default: 0.0) */
  gradientMapBlend?: number;
  /** Duration of gradientMapBlend transition in seconds (default: 0.6) */
  gradientMapBlendDuration?: number;

  // --- Displacement ---
  /** Number of glass slits (default: 45.0) */
  numSegments?: number;
  /** Angle of slits in radians (default: 0.15) */
  slitAngle?: number;
  /** X displacement in pixels (default: -12.0) */
  displacementX?: number;
  /** Y displacement in pixels (default: -20.0) */
  displacementY?: number;

  // --- Color Correction ---
  /** Levels black point (default: 0.0) */
  ccBlackPoint?: number;
  /** Levels white point (default: 0.9) */
  ccWhitePoint?: number;
  /** Midtone gamma (default: 1.2) */
  ccMidtoneGamma?: number;
  /** Output gamma (default: 1.2) */
  ccGamma?: number;
  /** Contrast boost (default: 0.0) */
  ccContrast?: number;

  // --- Light Effect ---
  /** Strength of light sweep effect (default: 0.2) */
  lightIntensity?: number;
  /**
   * Tint of the center element's specular highlight as RGB [0-1, 0-1, 0-1].
   * Use [0, 0, 0] to remove the highlight on dark backgrounds. (default: [1, 1, 1])
   */
  specularTint?: [number, number, number];
  /** Frame when light effect starts (default: 140) */
  lightStartFrame?: number;

  // --- Center Element ---
  /** Duration of center element animation cycle in seconds (default: 6.0) */
  centerAnimDuration?: number;

  // --- Canvas ---
  /** Target aspect ratio width/height for cover behavior (default: 3/2) */
  aspectRatio?: number;

  // --- Background ---
  /** Background color RGB [0-1, 0-1, 0-1] to blend bright areas with */
  backgroundColor?: [number, number, number];

  // --- Cycle Animation ---
  /** Whether to animate cycle repetitions (default: true) */
  animateCycleReps?: boolean;
  /** Starting value for cycle repetitions animation (default: 1.0) */
  cycleRepetitionsStart?: number;
  /** Ending value for cycle repetitions animation (default: 1.15) */
  cycleRepetitionsEnd?: number;
  /** Frame when cycle repetitions animation starts (default: 0) */
  cycleRepetitionsStartFrame?: number;
  /** Duration of cycle repetitions animation in frames (default: 140) */
  cycleRepetitionsDuration?: number;

  /**
   * `circleSlideUp` only (the other presets ignore it): its orb's size, as `RazorSenseSuccess`'s `orbSize` (1 its approved size,
   * held between 0.4 and 1.5). Unset, the orb grows and shrinks with the box as today's circle does (its approved size in a 500 x 800
   * box); set, this size in any box. Read as the orb starts.
   */
  orbSize?: number;

  // --- Callbacks ---
  /**
   * Called once it's showing, as its first frame draws (`circleSlideUp`: the orb hands over to the screen's tick about 1 s later;
   * where it can't play, at once). It's called again each time it shows a new first frame: after a colour-scheme change too, as
   * today's RazorSense is. Two are called once: `circleSlideUp` (its orb plays once) and `rippleWave` (Ray carries on through a
   * colour-scheme change, with no new first frame).
   */
  onLoad?: () => void;
  /**
   * Called when it can't animate here (it shows a still instead, or for `circleSlideUp` nothing). Not called with reduced motion,
   * the reader's setting rather than a failure: it shows its still (`circleSlideUp`: nothing) and calls `onLoad`
   */
  onError?: (error: Error) => void;

  className?: string;
  style?: React.CSSProperties;
};
```

## Usage Guidelines

**Do**

- Use `RazorSense` for immersive, branded visual moments: success screens, hero sections, login pages, and loading states.
- Use presets (`'default'`, `'zoomed'`, `'bottomWave'`, `'rippleWave'`, `'circleSlideUp'`) for quick setup.
- For `bottomWave`, lay the chat input over the RazorSense box, so the wave settles under it and pulses as it's typed in.
- Call `preloadRazorSenseAssets(preset)` before mounting so it starts drawing at once.
- Give `zoomed` a thinking band (at most 320 px tall and at least twice as wide) behind a thinking message, and a bigger box for a background.
- Layer `RazorSenseGradient` on top as a foreground icon overlay for the full Spark Animation pattern, over any preset but `rippleWave` (it draws Ray himself).

**Don't**

- Don't use `RazorSense` on React Native — it requires WebGL and is web-only.
- Don't rely on the shader props (`zoom`, `panX`, `edgeFeather`, the gradient maps and so on) to change a preset: they draw with RazorSense 2.0 (`rippleWave` with Ray's film) and ignore them.
- Don't lay a Ray mark over `rippleWave`: it draws Ray, so he'd show twice.
- Don't use `RazorSense` for simple transitions or button feedback — use standard CSS/framer-motion animations for lightweight effects.
- Don't pass hex/CSS colors to `backgroundColor` — it expects normalized RGB `[0-1, 0-1, 0-1]`.

## Example

Here are examples demonstrating various ways to use the RazorSense component:

### Basic Usage

Renders the default glass refraction animation filling its container.

```jsx
import React from 'react';
import { RazorSense, Box } from '@razorpay/blade/components';

const DefaultExample = () => {
  return (
    <Box width="100%" height="100vh">
      <RazorSense width="100%" height="100%" />
    </Box>
  );
};

export default DefaultExample;
```

### Using Presets

Presets provide ready-made configurations for common use cases.

```jsx
import React from 'react';
import { RazorSense, Box } from '@razorpay/blade/components';

const PresetExamples = () => {
  return (
    <Box display="flex" flexDirection="column" gap="spacing.6">
      {/* Zoomed-in closeup — good for card/badge backgrounds */}
      <Box width="100%" height="400px">
        <RazorSense width="100%" height="100%" preset="zoomed" />
      </Box>

      {/* Bottom wave — decorative footer/header strip */}
      <Box width="100%" height="250px">
        <RazorSense width="100%" height="100%" preset="bottomWave" />
      </Box>

      {/* Ripple wave — Ray dashing, for a full-page loader */}
      <Box width="100%" height="100vh">
        <RazorSense width="100%" height="100%" preset="rippleWave" />
      </Box>
    </Box>
  );
};

export default PresetExamples;
```

### Paused Video with Independent Light Animation

With RazorSense 2.0, `paused` holds the background on its first frame, and `onLoad` is called once it shows. Paused from when it mounts, the background shows that frame as its still, with no GPU memory, and starts drawing when `paused` turns false. The video and light props are accepted and ignored.

```jsx
import React from 'react';
import { RazorSense, Box } from '@razorpay/blade/components';

const PausedExample = () => {
  return (
    <Box width="100%" height="100vh">
      <RazorSense
        width="100%"
        height="100%"
        paused={true}
        startTime={8}
        animateLightIndependently={true}
        lightStartFrame={0}
      />
    </Box>
  );
};

export default PausedExample;
```

### Success Animation with Preloading

Uses `preloadRazorSenseAssets` to preload the 2.0 engine before mounting, combined with a success UI card and framer-motion animations. The orb hands over to the card's own tick, which comes in 1 s after `onLoad`.

```jsx
import React, { useState, useEffect } from 'react';
import { m as motion } from 'framer-motion';
import {
  RazorSense,
  preloadRazorSenseAssets,
  Box,
  Heading,
  Text,
  Button,
  CheckIcon,
} from '@razorpay/blade/components';

const SuccessAnimation = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [assetsPreloaded, setAssetsPreloaded] = useState(false);

  useEffect(() => {
    preloadRazorSenseAssets('circleSlideUp')
      .then(() => setAssetsPreloaded(true))
      .catch((error) => console.error('Failed to preload:', error));
  }, []);

  if (!assetsPreloaded) {
    return <div>Loading...</div>;
  }

  return (
    <Box
      position="relative"
      display="flex"
      alignItems="center"
      justifyContent="center"
      height="100vh"
      backgroundColor="surface.background.gray.intense"
    >
      {/* Background shader animation */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isLoaded ? 0 : 1 }}
        transition={{ delay: isLoaded ? 0.5 : 0, duration: isLoaded ? 1.5 : 0.3 }}
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -45%)',
        }}
      >
        <RazorSense
          width="500px"
          height="800px"
          preset="circleSlideUp"
          edgeFeather={[0, 0, 0.2, 0]}
          onLoad={() => setIsLoaded(true)}
        />
      </motion.div>

      {/* Success card */}
      <Box position="relative" zIndex={100} padding="spacing.10" maxWidth="500px">
        <Box
          backgroundColor="feedback.background.positive.subtle"
          borderRadius="max"
          width="80px"
          height="80px"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <CheckIcon size="xlarge" color="feedback.icon.positive.intense" />
        </Box>
        <Heading size="large" textAlign="center">
          You're officially in!
        </Heading>
        <Button variant="primary" size="large" isFullWidth>
          Get Started
        </Button>
      </Box>
    </Box>
  );
};

export default SuccessAnimation;
```
