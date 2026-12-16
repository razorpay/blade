import { useEffect, useRef, useState } from 'react';
import type { FreshDoc } from '../RazorSenseEngine/types';
import { errorText, noteHover, SLOW_LOAD_MS } from './hoverLog';

type HoverComp<Variant extends string> = {
  /** the comp drawn, and which it is: null before the first is in */
  drawn: { variant: Variant; doc: FreshDoc } | null;
  /** the last one asked for couldn't download (offline): nothing is drawn, and the button keeps its own hover */
  hasFailed: boolean;
};

/**
 * A Spark hover layer's comp: only the one it draws (`variant`: its color scheme, and for RazorSense its shape), downloaded the
 * first time it's asked for (each comp is a chunk of its own: comps/index.ts, generated). With every variant in one module, each
 * hover downloaded and parsed them all (the PR review). A new variant (a live light/dark switch, a button turned square) downloads
 * its comp then, and the one before stays drawn till it's in, so a hover playing through the switch doesn't drop to the button's
 * own meanwhile (as RazorSense 2.0's components do). If it can't download, `drawn` goes null and `hasFailed` says so: the layer
 * frees its stage, and the button keeps its own hover.
 */
const useHoverComp = <Variant extends string>(
  load: (variant: Variant) => Promise<FreshDoc>,
  /** the one to draw; null while it isn't known (the button not measured yet) or isn't wanted (nothing is downloaded) */
  variant: Variant | null,
  /** which hover, for hoverLog */
  name: string,
): HoverComp<Variant> => {
  const [comp, setComp] = useState<HoverComp<Variant>>({ drawn: null, hasFailed: false });
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (!variant) return undefined;
    let isAsked = true;
    const slow = window.setTimeout(
      () =>
        noteHover(
          name,
          `loading: its ${variant} comp hasn't arrived after ${SLOW_LOAD_MS / 1000} s`,
        ),
      SLOW_LOAD_MS,
    );
    loadRef
      .current(variant)
      .then((doc) => {
        window.clearTimeout(slow);
        // (the same comp again, as a switch back before the other came in: kept, so the layer isn't set up anew)
        if (isAsked)
          setComp((last) =>
            last.drawn?.doc === doc ? last : { drawn: { variant, doc }, hasFailed: false },
          );
      })
      .catch((error: unknown) => {
        window.clearTimeout(slow);
        if (!isAsked) return;
        noteHover(name, `off: its ${variant} comp failed to load (${errorText(error)})`);
        setComp({ drawn: null, hasFailed: true });
      });
    return () => {
      // (a newer variant asked for since: this one's answer is dropped)
      isAsked = false;
      window.clearTimeout(slow);
    };
  }, [variant, name]);

  return comp;
};

export { useHoverComp };
export type { HoverComp };
