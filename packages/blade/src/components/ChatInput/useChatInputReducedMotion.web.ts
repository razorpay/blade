import React from 'react';

/**
 * Whether the person has asked for reduced motion. False on the server and until the first
 * effect, which is fine for motion that only starts on focus or hover. Follows changes to the
 * setting while the page is open.
 */
const useChatInputReducedMotion = (): boolean => {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(query.matches);
    const handleChange = (event: MediaQueryListEvent): void => {
      setPrefersReducedMotion(event.matches);
    };
    query.addEventListener?.('change', handleChange);
    return () => query.removeEventListener?.('change', handleChange);
  }, []);

  return prefersReducedMotion;
};

export { useChatInputReducedMotion };
