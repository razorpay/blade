import { useEffect, useRef } from 'react';
import type { SidekickPull } from './SidekickPull';
import { RAY_BOX } from './rayBox';
import { canDraw } from './canDraw';
import type { RaySidekickPullProps } from './types';
import { useTheme } from '~components/BladeProvider';
import { useIsomorphicLayoutEffect } from '~utils/useIsomorphicLayoutEffect';
import { assignWithoutSideEffects } from '~utils/assignWithoutSideEffects';

/**
 * Ray pulls the sidekick panel in (flow 10.5; Figma 848:1875). Hover the trigger (the floating bar's Ask Ray) and he pops out of the
 * screen's right edge on his side; open the panel and he squashes into the edge, reaches out stretched, the panel comes after him and
 * he goes back in behind its edge, when `onPullEnd` brings the panel's own Ray up on its chat input.
 *
 * It renders nothing of its own in the layout: he's drawn on a canvas just under the panel. The panel and its Ray are the app's.
 */
const _RaySidekickPull = ({
  triggerRef,
  panelRef,
  isOpen,
  onPullEnd,
  watchedInputRef,
  contentRef,
  contentGap = 8,
  size = 'small',
}: RaySidekickPullProps): null => {
  const { colorScheme } = useTheme();
  const mode: 'light' | 'dark' = colorScheme === 'dark' ? 'dark' : 'light';
  const pullRef = useRef<SidekickPull | null>(null);
  const isOpenRef = useRef(isOpen);
  const onPullEndRef = useRef(onPullEnd);
  onPullEndRef.current = onPullEnd;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const width = RAY_BOX[size].width;
  const widthRef = useRef(width);
  widthRef.current = width;
  const gapRef = useRef(contentGap);
  gapRef.current = contentGap;
  const pullEnd = (): void => onPullEndRef.current?.();

  // his director loads with the first render (the engine is Ray's own chunk, shared); meanwhile an open plays as the panel's own slide
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !canDraw()) return undefined;
    let isUnmounted = false;
    import('./SidekickPull')
      .then((module) => {
        if (isUnmounted) return;
        pullRef.current = new module.SidekickPull({
          trigger: triggerRef.current,
          panel,
          input: watchedInputRef?.current ?? null,
          content: contentRef?.current ?? null,
          gap: gapRef.current,
          width: widthRef.current,
          mode: modeRef.current,
          isOpen: isOpenRef.current, // (already open: no pull, it's in)
          onPullEnd: pullEnd,
        });
      })
      .catch((error: unknown) => {
        if (!isUnmounted && __DEV__)
          console.error('[RaySidekickPull] his engine failed to load', error);
      });
    return () => {
      isUnmounted = true;
      pullRef.current?.dispose();
      pullRef.current = null;
    };
    // (the elements are the app's for the panel's life: made again only with a new panel or trigger)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelRef, triggerRef, watchedInputRef, contentRef]);

  // before the browser paints: the panel's open class never starts its own slide when he's pulling it
  useIsomorphicLayoutEffect(() => {
    if (isOpenRef.current === isOpen) return;
    isOpenRef.current = isOpen;
    const pull = pullRef.current;
    if (pull) pull.setOpen(isOpen);
    else if (isOpen) pullEnd(); // (not loaded: the panel slides in itself)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    pullRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    pullRef.current?.setWidth(width);
  }, [width]);

  useEffect(() => {
    pullRef.current?.setGap(contentGap);
  }, [contentGap]);

  return null;
};

const RaySidekickPull = assignWithoutSideEffects(_RaySidekickPull, {
  displayName: 'RaySidekickPull',
  componentId: 'RaySidekickPull',
});

export { RaySidekickPull };
