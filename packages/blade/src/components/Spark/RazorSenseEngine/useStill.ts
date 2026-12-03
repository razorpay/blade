import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { prefersReducedMotion } from './FreshStage';
import { CHUNK_RETRY_MS } from './chunkRetry';

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

/**
 * A component's still (a WebP data URL), for when it can't animate: no WebGL2, a GPU that only draws on the CPU, an engine that
 * didn't load, or frames too slow to keep up. Each still is its own module, loaded only once it's needed, for the color scheme
 * it's needed in. Null until then (and while it loads).
 *
 * A still whose chunk fails to load (offline, a deploy that removed the old chunks) is asked for again a while later, as the
 * states' chunks are (`CHUNK_RETRY_MS`), while it's still needed; `onFail` hears each failure (the PR review: it was dropped, so a
 * component that could only show its still showed nothing and said nothing). Meanwhile what it wraps shows as it would without it.
 */
const useStill = (
  isNeeded: boolean,
  colorScheme: 'light' | 'dark',
  load: (colorScheme: 'light' | 'dark') => Promise<string>,
  onFail?: (error: Error) => void,
): string | null => {
  const [still, setStill] = useState<{ colorScheme: string; src: string } | null>(null);
  // (each failure asks again a while later: a new attempt runs the load again)
  const [attempt, setAttempt] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;

  useEffect(() => {
    if (!isNeeded) return undefined;
    let isMounted = true;
    let retryTimer = 0;
    loadRef
      .current(colorScheme)
      .then((src) => {
        if (isMounted) setStill({ colorScheme, src });
      })
      .catch((error: unknown) => {
        if (!isMounted) return;
        onFailRef.current?.(toError(error));
        retryTimer = window.setTimeout(() => setAttempt((n) => n + 1), CHUNK_RETRY_MS);
      });
    return () => {
      isMounted = false;
      window.clearTimeout(retryTimer);
    };
  }, [isNeeded, colorScheme, attempt]);

  return isNeeded && still?.colorScheme === colorScheme ? still.src : null;
};

/**
 * `useStill`'s `onFail` for a component whose still is all it can show (reduced motion, or paused from its mount: no engine ran to
 * say why it can't animate): its `onError`, once, as an engine that can't start says so. Where its engine has failed it has
 * already said so, and a still that then fails isn't said again. Stable, so it can go to each of its stills.
 */
const useStillFail = (
  isStillAllItShows: boolean,
  onError?: (error: Error) => void,
): ((error: Error) => void) => {
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const isRequiredRef = useRef(isStillAllItShows);
  isRequiredRef.current = isStillAllItShows;
  const hasToldRef = useRef(false);
  return useCallback((error: Error) => {
    if (!isRequiredRef.current || hasToldRef.current) return;
    hasToldRef.current = true;
    onErrorRef.current?.(error);
  }, []);
};

/**
 * Reduced motion: a component shows only its still, with no GPU context (one drew a single still frame on a context of its own:
 * ~171 MB for the chat, the PR review). Read as it mounts.
 */
const useIsStillOnly = (): boolean => useState(prefersReducedMotion)[0];

/** a component showing only its still (reduced motion) is loaded once its still shows: `onLoad`, as its first frame would */
const useStillOnlyLoad = (isShown: boolean, onLoad?: () => void): void => {
  const onLoadRef = useRef(onLoad);
  onLoadRef.current = onLoad;
  useEffect(() => {
    if (isShown) onLoadRef.current?.();
  }, [isShown]);
};

/** a still laid over the box it stands in for */
const stillStyle: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 0,
  width: '100%',
  height: '100%',
  display: 'block',
  pointerEvents: 'none',
};

export { useStill, useStillFail, useIsStillOnly, useStillOnlyLoad, stillStyle };
