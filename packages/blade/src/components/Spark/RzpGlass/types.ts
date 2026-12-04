/**
 * RzpGlass Types
 *
 * TypeScript types for the RzpGlass WebGL shader component.
 * Uniforms are organized into logical groups matching the shader structure.
 */

import type { RzpGlassPreset } from './presets';

// ============================================
// COLORAMA CONFIG (Adobe AE v5 Pipeline)
// ============================================
type RzpGlassColoramaConfig = {
  /** Input range min (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  inputMin?: number;
  /** Input range max (default: 1.0). RazorSense ignores it: none of its presets draws with today's shader. */
  inputMax?: number;
  /** Gamma curve: <1 = brights, >1 = darks (default: 1.05). RazorSense ignores it: none of its presets draws with today's shader. */
  modifyGamma?: number;
  /** 0 = off, >0 = number of discrete steps (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  posterizeLevels?: number;
  /** Stretch/compress the index (default: 1.0). RazorSense ignores it: none of its presets draws with today's shader. */
  cycleRepetitions?: number;
  /** Static offset (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  phaseShift?: number;
  /** Cycling animation speed (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  cycleSpeed?: number;
  /** false = clamp, true = wrap/fract (default: false). RazorSense ignores it: none of its presets draws with today's shader. */
  wrapMode?: boolean;
  /** false = normal, true = reverse gradient (default: true). RazorSense ignores it: none of its presets draws with today's shader. */
  reverse?: boolean;
  /** 0 = full effect, 1 = original (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  blendWithOriginal?: number;
  /** Cross-fade between gradientMapSrc (0.0) and gradientMap2Src (1.0). Animates smoothly. (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  gradientMapBlend?: number;
  /** Duration of gradientMapBlend transition in seconds (default: 0.6). RazorSense ignores it: none of its presets draws with today's shader. */
  gradientMapBlendDuration?: number;
};

// ============================================
// DISPLACEMENT CONFIG
// ============================================
type RzpGlassDisplacementConfig = {
  /** Number of glass slits (default: 45.0). RazorSense ignores it: none of its presets draws with today's shader. */
  numSegments?: number;
  /** Angle of slits in radians (default: 0.15). RazorSense ignores it: none of its presets draws with today's shader. */
  slitAngle?: number;
  /** X displacement amount in pixels (default: -12.0). RazorSense ignores it: none of its presets draws with today's shader. */
  displacementX?: number;
  /** Y displacement amount in pixels (default: 20.0). RazorSense ignores it: none of its presets draws with today's shader. */
  displacementY?: number;
};

// ============================================
// CENTER ELEMENT CONFIG
// ============================================
type RzpGlassCenterElementConfig = {
  /** Toggle center element (default: true). RazorSense ignores it: none of its presets draws with today's shader. */
  enableCenterElement?: boolean;
  /** Duration of one animation cycle in seconds (default: 6.0). RazorSense ignores it: none of its presets draws with today's shader. */
  centerAnimDuration?: number;
};

// ============================================
// COLOR CORRECTION CONFIG
// ============================================
type RzpGlassColorCorrectionConfig = {
  /** Levels black point (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  ccBlackPoint?: number;
  /** Levels white point (default: 0.9). RazorSense ignores it: none of its presets draws with today's shader. */
  ccWhitePoint?: number;
  /** Midtone gamma (default: 1.2). RazorSense ignores it: none of its presets draws with today's shader. */
  ccMidtoneGamma?: number;
  /** Output gamma (default: 1.2). RazorSense ignores it: none of its presets draws with today's shader. */
  ccGamma?: number;
  /** Contrast boost (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  ccContrast?: number;
};

// ============================================
// CANVAS CONFIG
// ============================================
type RzpGlassCanvasConfig = {
  /**
   * Target aspect ratio (width / height) for the canvas cover behavior.
   * The canvas will fill the container while maintaining this ratio, cropping overflow.
   * Defaults to 3/2 (matching the default base video at 4500x3000).
   * Override for videos with different native aspect ratios (e.g. 16/9).
   * RazorSense ignores it: none of its presets draws with today's shader.
   */
  aspectRatio?: number;
};

// ============================================
// ZOOM & PAN CONFIG
// ============================================
type RzpGlassZoomPanConfig = {
  /** Zoom level (1.0 = normal, 2.0 = 2x zoom) (default: 1.0). RazorSense ignores it: none of its presets draws with today's shader. */
  zoom?: number;
  /** Horizontal pan offset (-1 to 1) (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  panX?: number;
  /** Vertical pan offset (-1 to 1) (default: 0.0). RazorSense ignores it: none of its presets draws with today's shader. */
  panY?: number;
  /** Per-side edge feathering: [top, right, bottom, left] clockwise (0 = none, 1 = max) (default: [0, 0, 0, 0]). RazorSense ignores it: none of its presets draws with today's shader. */
  edgeFeather?: [number, number, number, number];
};

// ============================================
// BACKGROUND COLOR CONFIG
// ============================================
type RzpGlassBackgroundConfig = {
  /** Background color to blend bright areas with. RGB array [0-1, 0-1, 0-1]. When not provided, no blending occurs. RazorSense ignores it: none of its presets draws with today's shader. */
  backgroundColor?: [number, number, number];
};

// ============================================
// EFFECT TOGGLES
// ============================================
type RzpGlassEffectToggles = {
  /** Enable displacement effect (default: true). RazorSense ignores it: none of its presets draws with today's shader. */
  enableDisplacement?: boolean;
  /** Enable colorama effect (default: true). RazorSense ignores it: none of its presets draws with today's shader. */
  enableColorama?: boolean;
  /** Enable bloom effect (default: true). RazorSense ignores it: none of its presets draws with today's shader. */
  enableBloom?: boolean;
  /** Enable light sweep effect (default: true). RazorSense ignores it: none of its presets draws with today's shader. */
  enableLightSweep?: boolean;
};

// ============================================
// LIGHT EFFECT CONFIG
// ============================================
type RzpGlassLightConfig = {
  /** Strength of light sweep effect (default: 0.2). RazorSense ignores it: none of its presets draws with today's shader. */
  lightIntensity?: number;
  /**
   * Tint applied to the center element's specular highlight as RGB [0-1, 0-1, 0-1].
   * The highlight is white by default; use [0, 0, 0] to suppress it entirely on dark backgrounds.
   * (default: [1, 1, 1])
   * RazorSense ignores it: none of its presets draws with today's shader.
   */
  specularTint?: [number, number, number];
  /** Frame when light effect starts (default: 140). RazorSense ignores it: none of its presets draws with today's shader. */
  lightStartFrame?: number;
};

// ============================================
// PLAYBACK CONFIG
// ============================================
type RzpGlassPlaybackConfig = {
  /** Holds it still (default: false). With RazorSense 2.0's presets, on its first frame (`onLoad` comes as it shows; `default` paused from its mount shows that frame as its still, with no GPU memory, till it plays); `zoomed` animates unless this is set */
  paused?: boolean;
  /** Video start time in seconds (default: 0). RazorSense ignores it: none of its presets draws with today's shader. */
  startTime?: number;
  /** Video end time in seconds (default: 14). RazorSense ignores it: none of its presets draws with today's shader. */
  endTime?: number;
  /** Animate light effect independently of video (default: true). RazorSense ignores it: none of its presets draws with today's shader. */
  animateLightIndependently?: boolean;
  /** Video playback rate multiplier — 1.0 = normal, 0.5 = half speed, 2.0 = double speed (default: 1.0). RazorSense ignores it: none of its presets draws with today's shader. */
  playbackRate?: number;
};

// ============================================
// CYCLE REPETITIONS ANIMATION CONFIG
// ============================================
type RzpGlassCycleAnimConfig = {
  /** Whether to animate cycle repetitions (default: true). RazorSense ignores it: none of its presets draws with today's shader. */
  animateCycleReps?: boolean;
  /** Starting value for cycle repetitions animation (default: 1.0). RazorSense ignores it: none of its presets draws with today's shader. */
  cycleRepetitionsStart?: number;
  /** Ending value for cycle repetitions animation (default: 1.15). RazorSense ignores it: none of its presets draws with today's shader. */
  cycleRepetitionsEnd?: number;
  /** Frame when cycle repetitions animation starts (default: 0). RazorSense ignores it: none of its presets draws with today's shader. */
  cycleRepetitionsStartFrame?: number;
  /** Duration of cycle repetitions animation in frames (default: 140). RazorSense ignores it: none of its presets draws with today's shader. */
  cycleRepetitionsDuration?: number;
};

// ============================================
// COMBINED CONFIG
// ============================================
type RzpGlassConfig = RzpGlassColoramaConfig &
  RzpGlassDisplacementConfig &
  RzpGlassCenterElementConfig &
  RzpGlassColorCorrectionConfig &
  RzpGlassCanvasConfig &
  RzpGlassZoomPanConfig &
  RzpGlassBackgroundConfig &
  RzpGlassEffectToggles &
  RzpGlassLightConfig &
  RzpGlassPlaybackConfig &
  RzpGlassCycleAnimConfig;

// ============================================
// ASSETS
// ============================================
type RzpGlassAssets = {
  /** URL to the video source (default: '/base_video.mp4'). Mutually exclusive with imageSrc. */
  videoSrc?: string;
  /**
   * URL to a static image to use as the base texture instead of a video.
   * When provided, videoSrc is ignored and no video element is created.
   */
  imageSrc?: string;
  /** URL to the gradient map image for colorama effect (default: '/colorama-gradient-map-2.jpg') */
  gradientMapSrc?: string;
  /** URL to a second gradient map for cross-fade blending via gradientMapBlend prop */
  gradientMap2Src?: string;
  /** URL to the center gradient map image for center ellipse effect (default: '/colorama-center-gradient-map.jpg') */
  centerGradientMapSrc?: string;
};

// ============================================
// PRESET DEFINITION
// A preset can specify both config values and asset URLs.
// Props always take priority over preset values.
// ============================================
type RzpGlassPresetDefinition = Partial<RzpGlassConfig> & Partial<RzpGlassAssets>;

// ============================================
// UNIFORM TYPES (for internal WebGL mapping)
// ============================================
type RzpGlassUniforms = {
  [key: string]: boolean | number | number[] | HTMLVideoElement | HTMLImageElement | undefined;
};

// ============================================
// COMPONENT PROPS
// ============================================
type RzpGlassProps = RzpGlassConfig & {
  /** CSS width (default: '100%') */
  width?: string | number;
  /** CSS height (default: '100%') */
  height?: string | number;
  /**
   * What it draws, with RazorSense 2.0:
   * - `default` (or no preset): `RazorSenseBackground`'s look, filling the box
   * - `zoomed`: the 2.0 thinking glow in a thinking band (a box at most 320 px tall and at least twice as wide, as behind a loading
   *   message), `RazorSenseBackground`'s look in a bigger box (picked from its box as it mounts)
   * - `circleSlideUp`: `RazorSenseSuccess`'s orb alone, rising to where the screen's own success tick goes (across the middle, 45 %
   *   down the video it covered) and handing over to it about 1 s after `onLoad` (its first frame), as today's circle did: its
   *   rise plays about 2.3x as fast as `RazorSenseSuccess`'s own, so screens keep their timing. Its size goes with its box, as
   *   today's circle's did with the video cover-fitted to it: its tuned size in a 500 x 800 box, from 0.5x to 1.5x of it elsewhere
   * - `bottomWave`: `RazorSenseBottomWave`'s wave, settled under the chat input laid over the box and pulsing as it's typed in (with
   *   no input over it, it drifts in the box)
   * - `rippleWave`: Ray's Dash film from `RayLoader`, held: he charges, dashes and holds the dash in the box's middle (at his 48 px)
   *   for as long as it's shown, with no finish (with reduced motion, a still of it). It draws Ray, so lay no Ray mark over it
   *
   * The props that set up today's shader and video (`zoom`, `panX`, `startTime`, the gradient maps, `backgroundColor`...) are
   * accepted and ignored.
   */
  preset?: RzpGlassPreset;
  /**
   * Base CDN path for loading default assets.
   * RazorSense ignores it: none of its presets draws with today's shader.
   */
  assetsPath?: string;
  /**
   * A canvas element generated by `generateGradientCanvas()` to use as the
   * colorama gradient map texture. When provided, hot-swaps the texture at
   * runtime without reinitializing the WebGL context.
   * RazorSense ignores it: none of its presets draws with today's shader.
   */
  gradientMapCanvas?: HTMLCanvasElement | null;
  /**
   * URL to a static image to use as the base texture instead of the default
   * video. When provided, no video element is created.
   * e.g. `imageSrc="/bottom-frame.jpg"`
   * RazorSense ignores it: none of its presets draws with today's shader.
   */
  imageSrc?: string;
  /**
   * URL to the gradient map image for the colorama effect.
   * Overrides the default gradient map. Changing this value re-initializes the WebGL context.
   * e.g. `gradientMapSrc="/my-gradient.jpg"`
   * RazorSense ignores it: none of its presets draws with today's shader.
   */
  gradientMapSrc?: string;
  /**
   * URL to a second gradient map for smooth cross-fading via the `gradientMapBlend` prop.
   * Changing this value re-initializes the WebGL context.
   * e.g. `gradientMap2Src="/colorama-gradient-map-green.jpg"`
   * RazorSense ignores it: none of its presets draws with today's shader.
   */
  gradientMap2Src?: string;
  /**
   * `circleSlideUp` only (the other presets ignore it): its orb's size, as `RazorSenseSuccess`'s `orbSize` (1 its approved size,
   * held between 0.4 and 1.5). Unset, the orb grows and shrinks with the box as today's circle does (its approved size in a 500 x 800
   * box); set, this size in any box. Read as the orb starts.
   */
  orbSize?: number;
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

export type {
  RzpGlassConfig,
  RzpGlassAssets,
  RzpGlassPresetDefinition,
  RzpGlassUniforms,
  RzpGlassProps,
};
