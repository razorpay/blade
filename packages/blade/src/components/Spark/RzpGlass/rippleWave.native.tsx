import type React from 'react';
import type { RzpGlassProps } from './types';

type RippleWaveProps = {
  isPaused?: boolean;
  colorScheme: 'light' | 'dark';
  onLoad?: () => void;
  onError?: (error?: unknown) => void;
  glassProps?: RzpGlassProps;
};

/** (RazorSense is web only: nothing on native) */
const RippleWave = (_props: RippleWaveProps): React.ReactElement | null => null;
const preloadRippleWave = (_colorScheme?: 'light' | 'dark', _assetsPath?: string): Promise<void> =>
  Promise.resolve();

export { RippleWave, preloadRippleWave };
export type { RippleWaveProps };
