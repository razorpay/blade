import type React from 'react';
import type { Delay, Motion } from '~tokens/global/motion';

type ShimmerTrigger = 'mount' | 'in-view';

type ShimmerProps = {
  /**
   * Blade text components to shimmer, like `Text`, `Heading` or `Link`.
   * Every Blade text inside the subtree shimmers. Icons, borders and backgrounds stay still.
   * All of them share one band, so text split into pieces (like `Amount`) sweeps as one.
   */
  children: React.ReactNode;

  /**
   * Turns the shimmer on or off. Switching it from `false` to `true` plays it again.
   *
   * @default true
   */
  isActive?: boolean;

  /**
   * When the shimmer starts playing.
   *
   * - `mount`: as soon as the text renders
   * - `in-view`: when the text scrolls into view
   *
   * @default ['mount']
   */
  motionTriggers?: ShimmerTrigger[];

  /**
   * How many times the light band sweeps across. Keep it finite for nudges.
   * Use `'infinite'` only for loading states, like "Thinking…".
   *
   * @default 2
   */
  repeat?: number | 'infinite';

  /**
   * Wait before the first sweep, as a motion delay token.
   *
   * @default 'gentle'
   */
  delay?: keyof Delay;

  /**
   * How long one sweep takes, as a motion duration token. Each sweep is followed by a pause of the same length.
   *
   * - `gentle` (480ms): quick glint, for small text like a badge
   * - `xgentle` (640ms): links and nudges
   * - `2xgentle` (960ms): slow and calm, for large text or loading states
   *
   * Faster tokens are left out on purpose: a sweep that quick reads as a flicker.
   *
   * @default 'xgentle'
   */
  duration?: ShimmerDuration;
};

type ShimmerDuration = Extract<keyof Motion['duration'], 'gentle' | 'xgentle' | '2xgentle'>;

type ShimmerContextValue = Required<Omit<ShimmerProps, 'children'>> & {
  /** False while an `in-view` shimmer waits for its text to scroll into view */
  hasStarted: boolean;
  /**
   * Web only. Each painted text element registers here so the group can be measured as one area.
   * Returns the cleanup that unregisters it.
   */
  registerElement?: (element: HTMLElement) => () => void;
};

export type { ShimmerProps, ShimmerContextValue };
