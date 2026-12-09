import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { canHover, whenHoverOrKeyboardFocus } from './hoverDevice';
import { whenHoverIntent } from './hoverIntent';
import { errorText, noteHover, SLOW_LOAD_MS } from './hoverLog';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

const motionQuery = (): MediaQueryList | null =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(REDUCED_MOTION)
    : null;

/**
 * Whether reduced motion is on, followed as it changes (the PR review: it was read once). No Spark hover plays with it, so
 * none is loaded or kept. (The GPU is checked once a layer is in: probing WebGL at the page's start is a long task on some GPUs.)
 */
const useReducedMotion = (): boolean => {
  const [isReduced, setIsReduced] = useState(() => Boolean(motionQuery()?.matches));
  useEffect(() => {
    const query = motionQuery();
    if (!query || typeof query.addEventListener !== 'function') return undefined;
    const onChange = (): void => setIsReduced(query.matches);
    onChange();
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return isReduced;
};

/**
 * A Spark hover's layer, loaded on demand (Button's hoverEffect): its module is imported once the pointer comes within 150 px of
 * the button, comes onto it, or a keyboard focuses it (hoverIntent), not as the button mounts, then kept. Till then, and while it
 * loads, the button keeps its own hover. A disabled or loading button never loads it. On a device that can't hover (a phone) it
 * also waits for a keyboard focus anywhere on the page (a tablet's keyboard) or a pointer that can hover: a phone downloads none
 * of it (the layers and their code were 12 KB gzipped a page, for nothing to play). With reduced motion it's not loaded, and a
 * loaded one is taken off (its canvases freed, the button's own hover back) until reduced motion is turned off again. A failed
 * load (offline, a stale deploy) leaves it null: the button keeps its own hover.
 *
 * Till it's loaded, render `<span ref={markerRef} hidden />` as a child of the button, where the layer goes: it's how the
 * button is found (a layer finds it as its parent too).
 */
const useLazyLayer = <P>(
  /** imports the layer (and starts what it will need for this button, so it all comes at once) */
  load: (button: HTMLElement | null) => Promise<React.ComponentType<P>>,
  isEnabled: boolean,
  /** which hover, for hoverLog */
  name = 'hover',
): { Layer: React.ComponentType<P> | null; markerRef: React.RefObject<HTMLSpanElement> } => {
  const [Layer, setLayer] = useState<React.ComponentType<P> | null>(null);
  const isReduced = useReducedMotion();
  const [canLoad, setCanLoad] = useState(canHover);
  // the pointer came near the button, onto it, or a keyboard focused it
  const [isWanted, setIsWanted] = useState(false);
  const markerRef = useRef<HTMLSpanElement>(null);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (canLoad || !isEnabled) return undefined;
    noteHover(name, 'waiting: nothing here can hover (a keyboard focus or a mouse loads it)');
    return whenHoverOrKeyboardFocus(null, () => setCanLoad(true));
  }, [canLoad, isEnabled, name]);

  useEffect(() => {
    const button = markerRef.current?.parentElement;
    if (!isEnabled || !canLoad || isReduced || isWanted || !button) return undefined;
    noteHover(name, 'waiting: the pointer to come near, or keyboard focus');
    return whenHoverIntent(button, () => setIsWanted(true));
  }, [isEnabled, canLoad, isReduced, isWanted, name]);

  useEffect(() => {
    if (isEnabled && canLoad && !Layer && isReduced) noteHover(name, 'off: reduced motion');
    if (!isEnabled || !canLoad || !isWanted || Layer || isReduced) return undefined;
    let isMounted = true;
    // (a load that hangs: the button keeps its own hover meanwhile, and it's noted)
    const slow = window.setTimeout(
      () =>
        noteHover(name, `loading: its layer's code hasn't arrived after ${SLOW_LOAD_MS / 1000} s`),
      SLOW_LOAD_MS,
    );
    loadRef
      .current(markerRef.current?.parentElement ?? null)
      .then((loaded) => {
        window.clearTimeout(slow);
        if (isMounted) setLayer(() => loaded);
      })
      .catch((error: unknown) => {
        window.clearTimeout(slow);
        // the button keeps its own hover (and the browser keeps a failed import for the page's life: no retry)
        noteHover(name, `off: its layer's code failed to load (${errorText(error)})`);
      });
    return () => {
      isMounted = false;
      window.clearTimeout(slow);
    };
  }, [isEnabled, canLoad, isWanted, Layer, isReduced, name]);

  return { Layer: isReduced ? null : Layer, markerRef };
};

export { useLazyLayer };
