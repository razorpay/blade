import React, { forwardRef, useEffect, useRef, useState } from 'react';
import type { RzpGlassProps } from './types';
import type { RippleWave as RippleWaveComponent } from './rippleWave';
import { RazorSenseBackground } from '../RazorSenseBackground';
import { ThinkingGlow } from '../RazorSenseChat/ThinkingGlow';
import { WaveInBox } from '../RazorSenseChat/WaveInBox';
import { RazorSenseSuccessBase } from '../RazorSenseSuccess/RazorSenseSuccess';
import { successPieceDark, successPieceLight } from '../RazorSenseSuccess/piece';
import { useBoxSize } from '../RazorSenseEngine/useBoxSize';
import { FRESH_RANGES, holdInRange } from '../RazorSenseEngine/freshRanges';
import type { FreshSuccessPiece } from '../RazorSenseEngine';
import { useTheme } from '~components/BladeProvider';
import { useMergeRefs } from '~utils/useMergeRefs';
import { logger } from '~utils/logger';
import { makeAccessible } from '~utils/makeAccessible';

/**
 * `zoomed` is RazorSense's thinking look: the 2.0 thinking glow, in a box up to this tall and at least this many times as wide as
 * it's tall (a band behind a thinking message: the Zoomed story's is 800 x 250). A box past that is a page or box background:
 * `RazorSenseBackground`'s look.
 */
const THINKING_BAND = { maxHeight: 320, minAspect: 2 };

/**
 * Where today's `circleSlideUp` puts the screen's tick, in its video (1.61:1, as `presets.ts` has it, cover-fitted to the box): the
 * middle across, 45 % down. Its circle rose to (0.50, 0.476) and went as the screen's tick popped in, 1 s after `onLoad` (measured
 * in Storybook); the Rzp Glass Success Animation story lays its tick at 45 % down its 500 x 800 box, which is (0.5, 0.45) in the video.
 */
const TICK_IN_VIDEO = { x: 0.5, y: 0.45, aspect: 1.61 };
/** when the screen's tick comes after `onLoad` (s): today's circle got there 0.94 to 1.0 s after it, and the story's tick pops at 1 s */
const TICK_AFTER_LOAD = 1;
/**
 * the orb's clock for `circleSlideUp` (the PR review: screens time their tick from `onLoad`, 0.55 to 1 s after it, or take RazorSense
 * away 1.4 to 1.5 s after mount, and can't change): `onLoad` at its first frame, as today's, its clock from where its rise starts
 * (the first key of its rise; before it the orb isn't drawn), and as fast as hands it over to the screen's tick (Blade's badge's
 * moment) 1 s after, as today's circle did. ~2.3x the success piece's own pace, which RazorSenseSuccess keeps.
 */
const orbClockFor = (piece: FreshSuccessPiece): { from: number; speed: number } => ({
  from: piece.y[0].t,
  speed: (piece.moments.badge - piece.y[0].t) / TICK_AFTER_LOAD,
});
/**
 * each mode's piece (its own pack: the orb drawn is the mode's, so its clock and place are read from it, the PR review), and its
 * clock made once, so it's the same object each render
 */
const ORB = {
  light: { piece: successPieceLight, clock: orbClockFor(successPieceLight) },
  dark: { piece: successPieceDark, clock: orbClockFor(successPieceDark) },
};

/** how wide today's `circleSlideUp` video is in a box, cover-fitted to it (CSS px) */
const videoWidthIn = (w: number, h: number): number => Math.max(w, h * TICK_IN_VIDEO.aspect);

/** the screen's tick in a box today's `circleSlideUp` covers (CSS px from its top-left) */
const tickIn = (w: number, h: number): [number, number] => {
  const videoW = videoWidthIn(w, h);
  const videoH = videoW / TICK_IN_VIDEO.aspect;
  return [w / 2 + (TICK_IN_VIDEO.x - 0.5) * videoW, h / 2 + (TICK_IN_VIDEO.y - 0.5) * videoH];
};

/**
 * the box the orb's size was reviewed in: the GST screen's and the Rzp Glass Success Animation story's, 500 x 800 (its video 1288 px
 * wide). There it's drawn at its tuned size
 */
const ORB_REVIEWED_VIDEO_W = videoWidthIn(500, 800);
/** the smallest the orb is sized from its box: 0.5, as reviewed (orbSize's own range goes lower, for a card) */
const ORB_FROM_BOX_MIN = 0.5;
/**
 * the orb's size in a box (`orbSize`), as today's circle grows and shrinks with its box: today's is part of the video cover-fitted
 * to it, so its size goes with the video's width (measured: at 420 x 360 it's 0.45 of its size at 500 x 800, as the video is). The
 * PR review: the orb was drawn at one size in every box. Held to `orbSize`'s range: the smallest screens' (the Superior plan
 * modal's 420 x 360, 0.45) at its smallest
 */
const orbSizeIn = (w: number, h: number): number =>
  Math.min(
    FRESH_RANGES.orbSize.max,
    Math.max(ORB_FROM_BOX_MIN, videoWidthIn(w, h) / ORB_REVIEWED_VIDEO_W),
  );

type Piece = 'background' | 'thinking' | 'success' | 'wave';

/** what a preset draws with RazorSense 2.0, given its box (only `zoomed` reads it) */
const pieceFor = (preset: RzpGlassProps['preset'], w: number, h: number): Piece => {
  if (preset === 'circleSlideUp') return 'success';
  if (preset === 'bottomWave') return 'wave';
  if (preset === 'zoomed' && h <= THINKING_BAND.maxHeight && w >= h * THINKING_BAND.minAspect) {
    return 'thinking';
  }
  return 'background';
};

/** its box, as today's: the size it's given, its own layer of the page, what it draws cut to it */
const boxStyle = (
  { width = '100%', height = '100%', style }: RzpGlassProps,
  extra?: React.CSSProperties,
): React.CSSProperties => ({
  width,
  height,
  position: 'relative',
  overflow: 'hidden',
  ...extra,
  ...style,
});

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

/** `rippleWave` (deprecated: `RayLoader` replaces it): its own module, loaded only for it */
const RippleWaveBox = forwardRef<HTMLDivElement, RzpGlassProps>(function RippleWaveBox(props, ref) {
  const mode = useTheme().colorScheme === 'dark' ? 'dark' : 'light';
  const [RippleWave, setRippleWave] = useState<typeof RippleWaveComponent | null>(null);
  const onErrorRef = useRef(props.onError);
  onErrorRef.current = props.onError;
  useEffect(() => {
    if (__DEV__) {
      logger({
        type: 'warn',
        moduleName: 'RazorSense',
        message:
          'preset="rippleWave" is deprecated and will be removed in the next major version. Use RayLoader instead (<RayLoader isLoading={…} onComplete={…} accessibilityLabel="…" />), and drop any logo or Ray mark drawn over it.',
      });
    }
  }, []);
  useEffect(() => {
    let isMounted = true;
    import('./rippleWave')
      .then((m) => {
        if (isMounted) setRippleWave(() => m.RippleWave);
      })
      .catch((error: unknown) => {
        if (isMounted) onErrorRef.current?.(toError(error));
      });
    return () => {
      isMounted = false;
    };
  }, []);
  return (
    <div ref={ref} className={props.className} style={boxStyle(props)}>
      {RippleWave ? (
        <RippleWave
          isPaused={Boolean(props.paused)}
          colorScheme={mode}
          glassProps={props}
          onLoad={props.onLoad}
          onError={(error) => onErrorRef.current?.(toError(error))}
        />
      ) : null}
    </div>
  );
});

/** every other preset, drawn with a RazorSense 2.0 piece in its box */
const FreshRazorSense = forwardRef<HTMLDivElement, RzpGlassProps>(function FreshRazorSense(
  props,
  ref,
) {
  const { preset, className, onLoad, onError } = props;
  const mode = useTheme().colorScheme === 'dark' ? 'dark' : 'light';
  // (only `paused` as the screen set it: today's `zoomed` preset is paused on a frame of its video, and still moves)
  const isPaused = Boolean(props.paused);
  const boxRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergeRefs(ref, boxRef);
  // what it draws, picked once its box is read, and again only for a new preset (a box that changes size doesn't swap it). The box
  // is read as it mounts, and followed only by the pieces placed by it. The pick is state, set as it's made (React's derive-from-
  // props: it renders again at once), not a ref written in render, which a render React throws away could pin (the PR review)
  const [picked, setPicked] = useState<{ preset: RzpGlassProps['preset']; piece: Piece } | null>(
    null,
  );
  const isPicked = picked !== null && picked.preset === preset;
  const box = useBoxSize(boxRef, !isPicked || picked?.piece !== 'background');
  // (only a box with a size: one mounted collapsed, or in a tab not shown yet, is read again as it opens. The PR review: a `zoomed`
  // mounted 0 px tall and opened to a page kept the small thinking glow)
  const hasSize = box !== null && box.w > 0 && box.h > 0;
  if (hasSize && !isPicked) setPicked({ preset, piece: pieceFor(preset, box.w, box.h) });
  // (picked, it stays: a box that collapses later keeps what it draws)
  const piece = isPicked ? picked.piece : null;

  let drawn: React.ReactElement | null = null;
  if (piece === 'background') {
    drawn = (
      <RazorSenseBackground
        width="100%"
        height="100%"
        isPaused={isPaused}
        onLoad={onLoad}
        onError={onError}
      />
    );
  } else if (piece === 'thinking' && box) {
    drawn = (
      <ThinkingGlow w={box.w} h={box.h} isPaused={isPaused} onLoad={onLoad} onError={onError} />
    );
  } else if (piece === 'wave' && box) {
    drawn = <WaveInBox w={box.w} h={box.h} isPaused={isPaused} onLoad={onLoad} onError={onError} />;
  } else if (piece === 'success' && box) {
    const [x, y] = tickIn(box.w, box.h);
    const orb = ORB[mode];
    const half = orb.piece.badge.size / 2;
    drawn = (
      <RazorSenseSuccessBase
        isOrbOnly
        clock={orb.clock}
        // (the screen's own size, or grown and shrunk with its box as today's circle is; read as it starts, so a box resized
        // mid-way doesn't restart it)
        orbSize={
          props.orbSize === undefined
            ? orbSizeIn(box.w, box.h)
            : holdInRange(props.orbSize, FRESH_RANGES.orbSize, 'RazorSense', 'orbSize')
        }
        isPaused={isPaused}
        onLoad={onLoad}
        onError={onError}
        style={{ position: 'absolute', left: `${x - half}px`, top: `${y - half}px` }}
      />
    );
  }
  return (
    <div
      ref={mergedRef}
      className={className}
      {...makeAccessible({ hidden: true })}
      style={boxStyle(props, { backgroundColor: 'transparent' })}
    >
      {drawn}
    </div>
  );
});

/**
 * RazorSense
 *
 * Razorpay's AI glass, drawn with RazorSense 2.0. Its props and presets are as they were; what each draws is 2.0's:
 * - `default` (and no preset): `RazorSenseBackground`'s look, filling the box.
 * - `zoomed`: the 2.0 thinking glow in a thinking band (a box at most 320 px tall and at least twice as wide), `RazorSenseBackground`'s
 *   look in a bigger box.
 * - `bottomWave`: the 2.0 bottom wave, settled under the chat input laid over the box, pulsing as it's typed in.
 * - `circleSlideUp`: `RazorSenseSuccess`'s orb alone, rising to where the screen's tick goes and timed to it (no badge or check of
 *   its own: the screen's tick is the one).
 * - `rippleWave`: drawn as before. Deprecated: use `RayLoader` instead; it will be removed in the next major version.
 *
 * `paused` holds it on a still frame; `onLoad` and `onError` are called as before. The props that set up today's shader and video
 * (`zoom`, `panX`, `startTime`, the gradient maps, `backgroundColor`...) have nothing to set in 2.0: they're accepted and left alone.
 */
const RazorSense = forwardRef<HTMLDivElement, RzpGlassProps>(function RazorSense(props, ref) {
  return props.preset === 'rippleWave' ? (
    <RippleWaveBox ref={ref} {...props} />
  ) : (
    <FreshRazorSense ref={ref} {...props} />
  );
});

export { RazorSense, tickIn, orbSizeIn, pieceFor };
