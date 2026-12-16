import { useState } from 'react';
import type React from 'react';
import { useIsomorphicLayoutEffect } from '~utils/useIsomorphicLayoutEffect';

type BoxSize = { w: number; h: number };

/**
 * A box's size (its client size, CSS px), read as it mounts and again as it changes; null till then. Off (`isEnabled` false), it
 * stops watching and keeps its last reading. A reading the same as the last one doesn't render again.
 */
const useBoxSize = (ref: React.RefObject<HTMLElement>, isEnabled = true): BoxSize | null => {
  const [size, setSize] = useState<BoxSize | null>(null);
  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!isEnabled || !el) return undefined;
    const read = (): void => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setSize((last) => (last && last.w === w && last.h === h ? last : { w, h }));
    };
    read();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [isEnabled]);
  return size;
};

export { useBoxSize };
export type { BoxSize };
