import React, { forwardRef, useEffect, useRef, useState } from 'react';
import type { RazorSenseSuccessProps } from './types';
import {
  LABEL_AFTER,
  LABEL_DUR,
  hexRgb,
  makeOverlay,
  overlayAt,
  tickOnlyAt,
  tickOnlyFor,
} from './successOverlay';
import type { SuccessOverlay } from './successOverlay';
import { successPieceDark, successPieceLight } from './piece';
import { loadSuccessComp } from './comps';
import { orbFadeOf, pieceWithOrbSize, withOrbSize } from './orbSize';
import { FRESH_RANGES, holdInRange } from '../RazorSenseEngine/freshRanges';
import { prefersReducedMotion } from '../RazorSenseEngine/FreshStage';
import { placeSpill, watchSpill } from '../RazorSenseEngine/spillClip';
import { runFreshStage, toHex } from '../RazorSenseEngine';
import type { FreshStage, FreshSuccessPiece } from '../RazorSenseEngine';
import { useTheme } from '~components/BladeProvider';
import { CheckIcon } from '~components/Icons';
import { Heading } from '~components/Typography';
import { screenReaderStyles } from '~components/VisuallyHidden';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { useMergeRefs } from '~utils/useMergeRefs';
import { makeAccessible } from '~utils/makeAccessible';

/** its canvas's sharpness (device px per CSS px): the orb is soft all over (blurred ~100 CSS px); the tick and badge are HTML */
const SUCCESS_DPR = 1;
/**
 * how long it may go from its start without its first frame on screen, or have its frames held by its GPU once it draws, before the
 * badge pops in alone (ms, counted while it runs): a success never waits on a GPU, whatever state its engine is in (a Direct3D copy
 * of its shader still compiling: a light Success on Intel UHD drew nothing for 8.8 s)
 */
const FIRST_FRAME_MS = 800;
/**
 * how long it may be on screen without starting (its engine or comps still downloading) before the badge pops in alone (ms). It
 * starts past any other RazorSense in line (an urgent turn: in line behind six others it started ~2.3 s late), and its waits count
 * from its start, not its mount: below the fold, it plays once it's scrolled to
 */
const START_MS = 2000;

/** where it is: playing (the orb drawn), the badge alone (it couldn't animate, or reduced motion), done (the badge with its check) */
type Phase = 'playing' | 'badge' | 'done';

/**
 * Its props inside Blade: `RazorSense`'s `circleSlideUp` draws the orb alone with it (the screen draws its own tick, which lands where
 * the orb ends, so Blade's badge and check would be a second one).
 */
type RazorSenseSuccessInternalProps = RazorSenseSuccessProps & {
  /** the orb alone: no badge, tick or label, nothing announced; done once the orb is gone */
  isOrbOnly?: boolean;
  /**
   * the orb's clock: it starts at `from` (s into its piece) and runs `speed` times as fast (`RazorSense` sets it with `isOrbOnly`,
   * so the orb hands over to the screen's tick as soon after `onLoad`, at its first frame, as today's circle did). Where the orb
   * doesn't play, `onLoad` comes at once, so a screen waiting on it still shows its tick: after `onError` where it can't animate;
   * with reduced motion, alone (the reader's setting, not a failure: no RazorSense calls `onError` for it, as today's never did)
   */
  clock?: { from: number; speed: number };
};

/** what's drawn over the orb, put on its elements (CSS px from the badge's middle) */
const putOverlay = (
  o: SuccessOverlay,
  ink: string,
  half: number,
  badge: HTMLElement | null,
  tick: SVGSVGElement | null,
  path: SVGPathElement | null,
  label: HTMLElement | null,
): void => {
  if (label) {
    label.style.opacity = String(o.label.opacity);
    label.style.transform = `translateY(${o.label.y}px)`;
  }
  if (badge) {
    badge.style.visibility = o.badge.isShown ? 'visible' : 'hidden';
    badge.style.opacity = String(o.badge.opacity);
    badge.style.transform = `scale(${o.badge.scale})`;
  }
  if (tick && path) {
    const { x, y, size, scale, opacity, d, stroke, color, isInk, isRound, dashOffset } = o.tick;
    tick.style.width = `${size}px`;
    tick.style.height = `${size}px`;
    tick.style.opacity = String(opacity);
    // (unseen, out of layout: it rides with the orb as it rises, far below the badge, and Firefox counted that for scrolling, a
    // scroll box round it growing ~400 px while it played, the badge box's layout containment notwithstanding: the PR review. Seen,
    // it's on the orb in its place)
    tick.style.display = opacity > 0 ? '' : 'none';
    tick.style.transform = `translate(${half + x - size / 2}px, ${
      half + y - size / 2
    }px) scale(${scale})`;
    path.setAttribute('d', d);
    path.setAttribute('stroke', isInk ? ink : `rgb(${color[0]},${color[1]},${color[2]})`);
    path.setAttribute('stroke-width', String(stroke));
    path.setAttribute('stroke-linecap', isRound ? 'round' : 'square');
    path.setAttribute('stroke-linejoin', isRound ? 'round' : 'miter');
    path.setAttribute('stroke-dashoffset', String(dashOffset));
  }
};

/**
 * RazorSenseSuccess
 *
 * RazorSense's success moment: a glass orb rises into place with a white tick on it, then shrinks and fades as Blade's success
 * badge pops in where it was, and the tick turns into the badge's check; its `label`, if it has one, comes in under the badge as it
 * pops in. It's the badge's size in the layout (80 px, and its label under it); the orb rises from below it, over what's there, and
 * goes. Plays once when it mounts, then the badge (and label) stay. Like RazorSense, it follows Blade's
 * color scheme (BladeProvider): light and dark are the same component, each its own tuning. The orb is drawn by the Fresh RazorSense
 * engine on one canvas, freed as soon as the orb is gone; the badge and check are Blade's own.
 *
 * @example
 * ```tsx
 * <RazorSenseSuccess label="Payment received" onComplete={() => setIsDone(true)} />
 * ```
 */
const RazorSenseSuccessBase = forwardRef<HTMLDivElement, RazorSenseSuccessInternalProps>(
  function RazorSenseSuccess(
    {
      isPaused = false,
      label,
      accessibilityLabel = 'Success',
      onComplete,
      onLoad,
      onError,
      className,
      style,
      testID,
      orbSize = 1,
      playbackRate = 1,
      showBadge = true,
      onSettle,
      isOrbOnly = false,
      clock,
    },
    forwardedRef,
  ) {
    const { colorScheme, theme } = useTheme();
    const mode = colorScheme === 'dark' ? 'dark' : 'light';
    // (its orb's settled size: the white tick over it with it; the doc's keys at it as it starts)
    const orbScale = holdInRange(orbSize, FRESH_RANGES.orbSize, 'RazorSenseSuccess', 'orbSize');
    // (how fast the whole piece plays, read as it starts: its clock, the badge's after it, and the wait for onComplete)
    const pace = holdInRange(
      playbackRate,
      FRESH_RANGES.playbackRate,
      'RazorSenseSuccess',
      'playbackRate',
    );
    const piece: FreshSuccessPiece = pieceWithOrbSize(
      mode === 'dark' ? successPieceDark : successPieceLight,
      orbScale,
    );
    const circle = theme.colors.feedback.background.positive.subtle;
    const ink = theme.colors.feedback.icon.positive.intense;
    const size = piece.badge.size;
    const z = piece.cssPerComp;
    const boxRef = useRef<HTMLDivElement>(null);
    const mergedRef = useMergeRefs(forwardedRef, boxRef);
    const orbRef = useRef<HTMLDivElement>(null);
    const badgeRef = useRef<HTMLDivElement>(null);
    const tickRef = useRef<SVGSVGElement>(null);
    const pathRef = useRef<SVGPathElement>(null);
    const labelRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<FreshStage | null>(null);
    const isPausedRef = useRef(isPaused);
    isPausedRef.current = isPaused;
    /** the badge alone's frame loop, started again as isPaused turns false (paused, it asks for no frames: the PR review) */
    const resumeBadgeRef = useRef<(() => void) | null>(null);
    const onCompleteRef = useRef(onComplete);
    onCompleteRef.current = onComplete;
    const onLoadRef = useRef(onLoad);
    onLoadRef.current = onLoad;
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;
    const onSettleRef = useRef(onSettle);
    onSettleRef.current = onSettle;
    // no badge of its own (`showBadge={false}`, or RazorSense's orb alone): the orb, then nothing; the screen's own badge is the one.
    // One path for both: the orb alone draws no white tick either (the screen's tick lands on it)
    const isBadgeless = isOrbOnly || !showBadge;
    const hasWhiteTick = !isOrbOnly;
    // (once: the orb's tick landed, or at once where the orb doesn't play)
    const isSettledRef = useRef(false);
    const settle = (): void => {
      if (isSettledRef.current) return;
      isSettledRef.current = true;
      onSettleRef.current?.();
    };
    // (once: its first frame, or at once where the orb can't play)
    const isLoadedRef = useRef(false);
    const load = (): void => {
      if (isLoadedRef.current) return;
      isLoadedRef.current = true;
      onLoadRef.current?.();
    };
    const [phase, setPhase] = useState<Phase>('playing');
    // (announced to screen readers as the badge pops in: its label, or its name)
    const [isAnnounced, setIsAnnounced] = useState(false);
    const isAnnouncedRef = useRef(false);
    const announce = (o: SuccessOverlay): void => {
      if (!o.badge.isShown || isAnnouncedRef.current) return;
      isAnnouncedRef.current = true;
      setIsAnnounced(true);
    };
    const phaseRef = useRef<Phase>('playing');
    // (the orb's clock as far as it has played: a new colour scheme mid-way carries on from there in its colours, not from its start
    // with its badge and label put back, as it plays once: the PR review)
    const playedToRef = useRef<number | null>(null);
    const isCompleteRef = useRef(false);
    const completeTimerRef = useRef(0);

    const complete = (): void => {
      if (isCompleteRef.current) return;
      isCompleteRef.current = true;
      onCompleteRef.current?.();
    };
    // onComplete once its end comes, its wait counted while it plays: isPaused holds it, and the rest comes once it plays again (the
    // PR review). Not after it's gone: unmounted first, it's never called
    const completeLeftRef = useRef<number | null>(null);
    const completeFromRef = useRef(0);
    const armComplete = (ms: number): void => {
      completeFromRef.current = performance.now();
      completeTimerRef.current = window.setTimeout(complete, ms);
    };
    const completeIn = (ms: number): void => {
      window.clearTimeout(completeTimerRef.current);
      completeLeftRef.current = ms;
      if (!isPausedRef.current) armComplete(ms);
    };
    useEffect(() => () => window.clearTimeout(completeTimerRef.current), []);
    // (where its spill would grow the page, Firefox: the watch that keeps its canvas cut to what the page holds)
    const stopSpillRef = useRef<() => void>(() => undefined);
    const stopSpill = (): void => {
      const stop = stopSpillRef.current;
      stopSpillRef.current = () => undefined;
      stop();
    };
    // the orb gone: its GPU context and memory go now (after this frame: the stage may be the one calling), and the watch on its
    // spill with it, whichever way it went (played out, or given up for its badge: the PR review)
    const freeStage = (): void => {
      stopSpill();
      const stage = stageRef.current;
      stage?.setDriver(null);
      window.setTimeout(() => {
        stage?.destroy();
        if (stageRef.current === stage) stageRef.current = null;
      }, 0);
    };
    const toPhase = (next: Phase): void => {
      if (phaseRef.current === 'done' || phaseRef.current === next) return;
      phaseRef.current = next;
      setPhase(next);
    };

    useEffect(() => {
      // (played, or showing the badge alone: a new color scheme only recolours it)
      if (phaseRef.current !== 'playing') return undefined;
      const overlay = makeOverlay();
      // (the check's colour, for the tick's turn into it; unread, no blend: the token itself at the hand-off, no colour of our own)
      const inkHex = toHex(ink);
      const inkRgb = inkHex ? hexRgb(inkHex) : null;
      const m = piece.moments;
      // (couldn't animate, or still had nothing drawn after a moment: a success doesn't wait on a GPU; the badge pops in alone. With
      // no badge it's done at once: settled and complete, so a screen waiting on either shows its own badge now; the orb alone also
      // calls onLoad, so a screen waiting on it shows its own tick)
      const toBadge = (): void => {
        freeStage();
        if (isBadgeless) {
          toPhase('done');
          if (isOrbOnly) load();
          settle();
          complete();
        } else toPhase('badge');
      };
      // reduced motion: the badge as it ends, with its check, and nothing drawn by the GPU (no badge: nothing)
      if (prefersReducedMotion()) {
        toBadge();
        return undefined;
      }
      let hasDrawn = false;
      let isStarted = false;
      let startWait = 0;
      let frameWait = 0;
      // (never started, or started and never drew, or its GPU held its frames: the badge pops in alone, and onError says why)
      const giveUp = (why: string): void => {
        if (phaseRef.current !== 'playing') return;
        onErrorRef.current?.(new Error(`RazorSenseSuccess: ${why}`));
        toBadge();
      };
      // its first frame within FIRST_FRAME_MS of its start, counted while it runs (paused, in a hidden tab or scrolled away, it waits)
      const waitForFrame = (): void => {
        frameWait = window.setTimeout(() => {
          frameWait = 0;
          if (hasDrawn || phaseRef.current !== 'playing') return;
          if (stageRef.current?.hasEngine() && !stageRef.current.isRunning()) waitForFrame();
          else giveUp(`no first frame within ${FIRST_FRAME_MS} ms of its start`);
        }, FIRST_FRAME_MS);
      };
      // on screen and not started within START_MS: the badge
      const armStart = (): void => {
        if (startWait || isStarted) return;
        startWait = window.setTimeout(() => {
          if (!isStarted) giveUp(`not started within ${START_MS} ms on screen`);
        }, START_MS);
      };
      const orb = orbRef.current;
      let seen: IntersectionObserver | null = null;
      if (typeof IntersectionObserver === 'undefined' || !orb) armStart();
      else {
        seen = new IntersectionObserver((entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          seen?.disconnect();
          seen = null;
          armStart();
        });
        seen.observe(orb);
      }
      const stop = runFreshStage({
        moduleName: 'RazorSenseSuccess',
        getBox: () => orbRef.current,
        stageRef,
        // (its color scheme's comp only: a new scheme downloads its own)
        loadComps: () => loadSuccessComp(mode),
        shouldStart: () => phaseRef.current === 'playing',
        // (its comp asks for a clear canvas: its engine is made ahead, a step at a time)
        engineAlpha: true,
        start: (stage, made) => {
          // (RazorSense's orb alone is sized whole, its rise too, as today's circle is with its box: the PR review. On a card it
          // rises in as big as tuned and settles to its size)
          const doc = withOrbSize(
            made,
            orbScale,
            isOrbOnly ? 0 : piece.moments.top ?? piece.moments.tick,
          );
          const engine = stage.mount({
            doc,
            opts: { fit: 'fixed', scale: z, alpha: true, paused: true, dpr: SUCCESS_DPR },
          });
          if (!engine) return false;
          // its canvas (the whole comp, ~440 x 812 CSS px round the badge) spills past the component: its badge box's layout
          // containment keeps that out of scrolling in Chrome and Safari. Firefox counts it (the PR review: the page grew while it
          // played), so there its canvas is cut to what the page already holds, and the engine shows the part of the comp the cut
          // canvas covers: the orb stays where it is
          const orbBox = {
            left: size / 2 - piece.anchor.x * z,
            top: size / 2 - piece.anchor.y * z,
            width: piece.comp.w * z,
            height: piece.comp.h * z,
          };
          const orbEl = orbRef.current;
          if (orbEl) {
            stopSpillRef.current = watchSpill(orbEl, () => {
              // (gone to its badge meanwhile: its canvas and engine are gone too)
              if (!orbEl.isConnected) return;
              const [cutX, cutY] = placeSpill(orbEl, orbBox);
              const w = parseFloat(orbEl.style.width);
              const h = parseFloat(orbEl.style.height);
              const isCut = cutX > 0 || cutY > 0 || w < orbBox.width || h < orbBox.height;
              engine.player.region(isCut ? [cutX / z, cutY / z, w / z, h / z] : null, SUCCESS_DPR);
            });
          }
          // (no badge: its white tick follows the orb out, by the orb's own keys)
          const tickOnly = hasWhiteTick && isBadgeless ? tickOnlyFor(piece, orbFadeOf(doc)) : null;
          let t = playedToRef.current ?? clock?.from ?? 0;
          const rate = (clock?.speed ?? 1) * pace;
          let heldMs = 0;
          stage.setDriver((eng, dt) => {
            // its clock holds till its first frame is on screen, and while its GPU holds its frames back (a Direct3D copy of its shader
            // compiling): the orb plays whole from its start. Held past FIRST_FRAME_MS in one go once it has drawn, the badge
            if (!hasDrawn || eng.waitsOnGpu?.()) {
              if (hasDrawn) heldMs += dt * 1000;
              if (heldMs > FIRST_FRAME_MS) {
                giveUp(`its GPU held its frames for ${FIRST_FRAME_MS} ms`);
                return;
              }
              eng.player.seek(t, t);
              return;
            }
            // (frames flowing again: a later hold counts from nothing, so short holds don't add up to the badge)
            heldMs = 0;
            t += dt * rate;
            playedToRef.current = t;
            // its tick landed on the orb: a screen with its own badge brings it in now
            if (t >= m.land) settle();
            // the orb gone: its canvas goes, and what's left is the badge with Blade's own check (no badge: nothing, and it's complete)
            if (t >= m.gone) {
              freeStage();
              phaseRef.current = 'done';
              setPhase('done');
              completeIn(isBadgeless ? 0 : (Math.max(0, m.end - t) * 1000) / rate);
              return;
            }
            eng.player.seek(t, t);
            if (!hasWhiteTick) return;
            if (tickOnly) {
              tickOnlyAt(tickOnly, t, overlay);
              putOverlay(overlay, ink, size / 2, null, tickRef.current, pathRef.current, null);
              return;
            }
            announce(overlayAt(piece, t, inkRgb, overlay));
            putOverlay(
              overlay,
              ink,
              size / 2,
              badgeRef.current,
              tickRef.current,
              pathRef.current,
              labelRef.current,
            );
          });
          stage.setPaused(isPausedRef.current);
          return true;
        },
        onFail: (error) => {
          window.clearTimeout(startWait);
          window.clearTimeout(frameWait);
          onErrorRef.current?.(error);
          toBadge();
        },
        onRelease: () => undefined,
        // (past any other RazorSense in line; its waits count from here)
        isUrgent: true,
        onStarted: () => {
          isStarted = true;
          window.clearTimeout(startWait);
          if (!hasDrawn && !frameWait) waitForFrame();
        },
        onDrawn: () => {
          hasDrawn = true;
          load();
        },
      });
      return () => {
        window.clearTimeout(startWait);
        window.clearTimeout(frameWait);
        seen?.disconnect();
        stopSpill();
        stop();
      };
      // isPaused is read live (its own effect); ink and the piece are read when it starts
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode]);

    useEffect(() => {
      stageRef.current?.setPaused(isPaused);
      if (!isPaused) resumeBadgeRef.current?.();
      // (its wait for onComplete: completeIn)
      if (completeLeftRef.current === null || isCompleteRef.current) return;
      if (isPaused) {
        window.clearTimeout(completeTimerRef.current);
        completeLeftRef.current = Math.max(
          0,
          completeLeftRef.current - (performance.now() - completeFromRef.current),
        );
      } else armComplete(completeLeftRef.current);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isPaused]);

    // the badge alone (no orb): it pops in as Blade's does, with its check, then it's done (at once for reduced motion, where nothing
    // plays, so nothing is held). isPaused holds it as it holds the orb: its clock and onSettle wait, and it carries on from there once
    // it plays again (the PR review)
    useEffect(() => {
      if (phase !== 'badge') return undefined;
      if (prefersReducedMotion()) {
        settle();
        toPhase('done');
        complete();
        return undefined;
      }
      // (the badge in place of the orb's landed tick: settled as it comes in)
      if (!isPausedRef.current) settle();
      const overlay = makeOverlay();
      const alone = { ...piece, tick: { ...piece.tick, on: false } };
      // (how far it has played, on its clock: counted from frame to frame while it isn't paused)
      let played = 0;
      let last: number | null = performance.now();
      let raf = 0;
      let isOver = false;
      // (till its label is in too)
      const until = Math.max(piece.moments.badgeEnd, piece.moments.badge + LABEL_AFTER + LABEL_DUR);
      const step = (now: number): void => {
        raf = 0;
        // (paused: the loop stops here, and resumeBadgeRef starts it again, its clock from where it was)
        if (isPausedRef.current) {
          last = null;
          return;
        }
        settle();
        if (last !== null) played += ((now - last) / 1000) * pace;
        last = now;
        const t = piece.moments.badge + played;
        if (t >= until) {
          isOver = true;
          toPhase('done');
          completeIn((Math.max(0, piece.moments.end - until) * 1000) / pace);
          return;
        }
        announce(overlayAt(alone, t, null, overlay));
        putOverlay(overlay, ink, size / 2, badgeRef.current, null, null, labelRef.current);
        raf = requestAnimationFrame(step);
      };
      const play = (): void => {
        if (!raf && !isOver) raf = requestAnimationFrame(step);
      };
      resumeBadgeRef.current = play;
      play();
      return () => {
        resumeBadgeRef.current = null;
        cancelAnimationFrame(raf);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase]);

    const isDone = phase === 'done';
    return (
      <div
        ref={mergedRef}
        className={className}
        {...metaAttribute({ name: MetaConstants.RazorSenseSuccess, testID })}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: `${theme.spacing[6]}px`,
          ...style,
        }}
      >
        <div
          {...(isBadgeless
            ? makeAccessible({ hidden: true })
            : makeAccessible({ role: 'img', label: accessibilityLabel }))}
          // (the orb's canvas spills past it: layout containment keeps that from growing the page, drawn but not counted for
          // scrolling; in Firefox its canvas is cut instead, above)
          style={{
            position: 'relative',
            width: `${size}px`,
            height: `${size}px`,
            flexShrink: 0,
            contain: 'layout',
          }}
        >
          {/* the orb's canvas, laid so the orb's place is the badge's middle; it rises from below, over what's there */}
          {phase === 'playing' ? (
            <div
              ref={orbRef}
              style={{
                position: 'absolute',
                left: `${size / 2 - piece.anchor.x * z}px`,
                top: `${size / 2 - piece.anchor.y * z}px`,
                width: `${piece.comp.w * z}px`,
                height: `${piece.comp.h * z}px`,
                pointerEvents: 'none',
              }}
            />
          ) : null}
          {/* (no badge: the screen's own badge is the one; the orb alone has no white tick either, the screen's tick is the one) */}
          {isBadgeless ? null : (
            <div
              ref={badgeRef}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                backgroundColor: circle,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                visibility: isDone ? 'visible' : 'hidden',
                ...(isDone ? { opacity: 1, transform: 'none' } : null),
              }}
            >
              {isDone || phase === 'badge' ? (
                <CheckIcon size="xlarge" color="feedback.icon.positive.intense" />
              ) : null}
            </div>
          )}
          {hasWhiteTick && phase === 'playing' ? (
            <svg
              ref={tickRef}
              viewBox="0 0 100 100"
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                overflow: 'visible',
                pointerEvents: 'none',
                opacity: 0,
                transformOrigin: 'center',
              }}
            >
              <path ref={pathRef} fill="none" pathLength={1} strokeDasharray="1 1" />
            </svg>
          ) : null}
        </div>
        {/* its label: in its place from the start (nothing moves when it comes in), shown as the badge pops in (no badge: none) */}
        {isBadgeless ? null : (
          <>
            {label ? (
              <div
                ref={labelRef}
                style={{
                  textAlign: 'center',
                  opacity: isDone ? 1 : 0,
                  transform: isDone ? 'none' : 'translateY(20px)',
                }}
              >
                <Heading as="span" size="large" textAlign="center">
                  {label}
                </Heading>
              </div>
            ) : null}
            {/* (said once as the badge pops in, politely: the badge itself is an image with a name, which nothing announces) */}
            <span
              {...makeAccessible({ liveRegion: 'polite' })}
              style={screenReaderStyles as React.CSSProperties}
            >
              {isAnnounced || isDone ? label ?? accessibilityLabel : ''}
            </span>
          </>
        )}
      </div>
    );
  },
);

/** (its props as Blade's users see them: the internal ones are RazorSense's) */
const RazorSenseSuccess = RazorSenseSuccessBase as React.ForwardRefExoticComponent<
  RazorSenseSuccessProps & React.RefAttributes<HTMLDivElement>
>;

export { RazorSenseSuccess, RazorSenseSuccessBase };
