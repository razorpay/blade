import type React from 'react';

type RippleWaveProps = {
  isPaused?: boolean;
  colorScheme: 'light' | 'dark';
  onLoad?: () => void;
  onError?: (error?: unknown) => void;
};

/** (RazorSense is web only: nothing on native) */
const RippleWave = (_props: RippleWaveProps): React.ReactElement | null => null;
const preloadRippleWave = (_colorScheme?: 'light' | 'dark'): Promise<void> => Promise.resolve();

export { RippleWave, preloadRippleWave };
export type { RippleWaveProps };
