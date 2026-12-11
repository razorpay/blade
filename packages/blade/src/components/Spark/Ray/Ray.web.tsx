import React, { forwardRef, useEffect, useRef, useState } from 'react';
import type { RayMount } from './RayMount';
import { RAY_BOX } from './rayBox';
import { canDraw } from './canDraw';
import type { RayProps } from './types';
import { useTheme } from '~components/BladeProvider';
import BaseBox from '~components/Box/BaseBox';
import { VisuallyHidden } from '~components/VisuallyHidden';
import { getStyledProps } from '~components/Box/styledProps';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';
import { makeAccessible } from '~utils/makeAccessible';
import { makeSize } from '~utils/makeSize';
import { useMergeRefs } from '~utils/useMergeRefs';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import type { BladeElementRef } from '~utils/types';

// how long his status region is there, empty, before his label goes in: screen readers announce a live region's text as it changes,
// not text it already has as it appears, and they only see a change once the region is in their accessibility tree. Filled in the
// same task it's added in, the label isn't announced (VoiceOver on Chrome); 100 ms leaves room for slower screen readers too.
const STATUS_FILL_MS = 100;

/**
 * Ray, Razorpay's AI mascot, drawn by Ray Studio's engine.
 *
 * He sits on a surface (usually the chat input), idles, watches what's typed, looks at the pointer and flips a coin when
 * clicked; while an answer is being worked on he plays its states (reading, thinking, searching, calling, writing,
 * working), handing over from one to the next mid-move. He also shows how an answer ended (`outcome`), when the app is
 * offline (`isOffline`) and when it's listening (`isListening`), and wears what he's given (`_wear`, private for now). His
 * box is his rest footprint and never changes size; what he does around it (props, a coin in the air, the hop) draws outside
 * it without affecting layout.
 */
const _Ray = (
  {
    entrance = 'none',
    state = 'idle',
    idle = 'look',
    size = 'medium',
    isVisible = true,
    shouldUnmountWhenHidden = false,
    watchedInputRef,
    shouldReactToPointer = true,
    accessibilityLabel,
    isOffline = false,
    isListening = false,
    voiceStream,
    outcome,
    _wear,
    testID,
    _lookY = 0,
    _scale = 1,
    _preloadState,
    ...rest
  }: RayProps,
  ref: React.Ref<BladeElementRef>,
): React.ReactElement | null => {
  const { colorScheme } = useTheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const boxRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<RayMount | null>(null);
  const mergedRef = useMergeRefs(ref, boxRef);
  const options = {
    entrance,
    state,
    idle,
    size,
    isHidden: !isVisible,
    shouldReactToPointer,
    colorScheme: scheme,
    isOffline,
    isListening,
    outcome,
    lookY: _lookY,
    scale: _scale,
    preload: _preloadState,
    wear: {
      hair: _wear?.hair ?? 'none',
      eyewear: _wear?.eyewear ?? 'none',
      outfit: _wear?.outfit ?? 'none',
    },
  } as const;
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const inputRefRef = useRef(watchedInputRef);
  inputRefRef.current = watchedInputRef;
  const voiceStreamRef = useRef(voiceStream);
  voiceStreamRef.current = voiceStream;

  // shouldUnmountWhenHidden: his box is removed once he's hopped off (his director says when) and comes back, laid out at
  // once, as soon as he's asked back
  const [isRemoved, setIsRemoved] = useState(shouldUnmountWhenHidden && !isVisible);
  if (isRemoved && (isVisible || !shouldUnmountWhenHidden)) setIsRemoved(false);
  const shouldUnmountRef = useRef(shouldUnmountWhenHidden);
  shouldUnmountRef.current = shouldUnmountWhenHidden;
  const wasRemovedRef = useRef(isRemoved); // his box was removed (or never laid out): back, he comes up out of the surface
  const hasMountedRef = useRef(false); // a director has started him: the landing dash is once, not again for a new one
  // `outcome` has had its turn (played, or cut short): a new director (his box back, reduced motion changed) doesn't play it again;
  // set again, it plays
  const isOutcomeOverRef = useRef(false);
  useEffect(() => {
    if (outcome) isOutcomeOverRef.current = false;
  }, [outcome]);

  // prefers-reduced-motion is read as his director starts, so when it changes while he's up a new director takes over, still or
  // moving as it now says (not read once and kept for good)
  const [motionChanges, setMotionChanges] = useState(0);
  // his status region is empty when it appears (on mount, back after his box was removed, or as he's given a label) and gets his
  // label STATUS_FILL_MS later, so a Ray that mounts already searching has it announced (see STATUS_FILL_MS)
  const hasStatus = !isRemoved && Boolean(accessibilityLabel);
  const [isStatusReady, setIsStatusReady] = useState(false);
  useEffect(() => {
    if (!hasStatus) {
      setIsStatusReady(false); // (gone: empty again when it's back)
      return undefined;
    }
    const timer = setTimeout(() => setIsStatusReady(true), STATUS_FILL_MS);
    return () => clearTimeout(timer); // (unmounted, or gone again before it's filled)
  }, [hasStatus]);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (typeof query.addEventListener !== 'function') return undefined;
    const onChange = (): void => setMotionChanges((n) => n + 1);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  // his director and engine load with his first render, a chunk of their own as each film is, so an app that imports Blade's
  // components without rendering him never downloads them; his box is laid out meanwhile (RAY_BOX)
  useEffect(() => {
    if (isRemoved || !boxRef.current || !canDraw()) return undefined;
    const isReturning = wasRemovedRef.current;
    let mount: RayMount | null = null;
    let isUnmounted = false;
    import('./RayMount')
      .then((module) => {
        if (isUnmounted || !boxRef.current) return;
        const latest = optionsRef.current; // (the latest props, if they changed while it loaded)
        const entrance = hasMountedRef.current ? 'none' : latest.entrance;
        // back after his box was removed: he starts hopped off and comes up out of the surface
        mount = new module.RayMount(
          boxRef.current,
          isReturning ? { ...latest, entrance: 'none', isHidden: true } : { ...latest, entrance },
        );
        hasMountedRef.current = true;
        wasRemovedRef.current = false;
        if (isOutcomeOverRef.current) mount.skipOutcome();
        mount.onOutcomeOver = () => {
          isOutcomeOverRef.current = true;
        };
        mount.setInputRef(inputRefRef.current ?? null);
        mount.setVoiceStream(voiceStreamRef.current ?? null);
        mount.onAway = () => {
          if (!shouldUnmountRef.current || !optionsRef.current.isHidden) return;
          wasRemovedRef.current = true;
          setIsRemoved(true);
        };
        if (isReturning) mount.update(optionsRef.current);
        mountRef.current = mount;
      })
      .catch((error: unknown) => {
        // not loaded (offline, blocked, a chunk that failed) or it failed to start: said in development, and his box stays, empty.
        // Not tried again: browsers keep a failed import() for the page's life (checked in Chromium, Firefox and WebKit: no second
        // request), so only a reload loads it (a retry would get the same failure)
        if (!isUnmounted && __DEV__) console.error('[Ray] his engine failed to load', error);
      });
    return () => {
      isUnmounted = true;
      mount?.dispose();
      mountRef.current = null;
    };
  }, [isRemoved, motionChanges]);

  useEffect(() => {
    mountRef.current?.update(optionsRef.current);
  }, [
    state,
    idle,
    size,
    isVisible,
    shouldReactToPointer,
    scheme,
    isOffline,
    isListening,
    outcome,
    _lookY,
    _scale,
    _preloadState,
    _wear?.hair,
    _wear?.eyewear,
    _wear?.outfit,
  ]);

  useEffect(() => {
    mountRef.current?.setInputRef(watchedInputRef ?? null);
  }, [watchedInputRef]);

  useEffect(() => {
    mountRef.current?.setVoiceStream(voiceStream ?? null);
  }, [voiceStream]);

  useEffect(() => {
    if (!shouldUnmountWhenHidden || isVisible) return;
    if (mountRef.current) {
      // his director says when he's away (onAway); set while he was already away, it hasn't said since: it says again now (else,
      // turned on while he was hidden, his box would stay)
      mountRef.current.update(optionsRef.current);
      return;
    }
    // nothing's drawing him (no canvas, not loaded yet, or it couldn't load): there's no hop to wait for
    wasRemovedRef.current = true;
    setIsRemoved(true);
  }, [isVisible, shouldUnmountWhenHidden]);

  if (isRemoved) return null;

  const box = RAY_BOX[size];

  return (
    <BaseBox
      ref={mergedRef as never}
      position="relative"
      flexShrink={0}
      width={makeSize(box.width)}
      height={makeSize(box.height)}
      // decorative without a label: hidden from assistive tech, picture and all
      {...(accessibilityLabel ? {} : makeAccessible({ hidden: true }))}
      {...metaAttribute({ name: MetaConstants.Ray, testID })}
      {...makeAnalyticsAttribute(rest)}
      {...getStyledProps(rest)}
    >
      {/* with a label: one status region, there for as long as he has a label, its text the label while he's visible. Screen readers
          announce a live region's text as it changes ("Searching…", then "Done"), not a new role or an aria-label change, and his
          picture (his director's canvases) is hidden from them */}
      {accessibilityLabel ? (
        <VisuallyHidden>
          <span {...makeAccessible({ role: 'status', liveRegion: 'polite' })}>
            {isStatusReady && isVisible ? accessibilityLabel : ''}
          </span>
        </VisuallyHidden>
      ) : null}
    </BaseBox>
  );
};

const Ray = assignWithoutSideEffects(forwardRef(_Ray), {
  displayName: 'Ray',
  componentId: 'Ray',
});

export { Ray };
