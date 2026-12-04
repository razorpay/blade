import { logger } from '~utils/logger';

type FreshRange = { min: number; max: number };

/**
 * The sizes apps may set on the Fresh RazorSense components: sensible ranges, not free. RazorSense was tuned at flow 9's sizes;
 * past these it stops looking like itself, so a value outside its range is held at the nearest end (with a warning in development).
 */
const FRESH_RANGES = {
  /** the whole effect bigger or smaller, bands included */
  scale: { min: 0.75, max: 1.25 },
  /**
   * the chat input the chat background stretches to (CSS px): down to a phone's (a 320 px screen's input, 0.33x flow 9's 840) and up
   * to 1.5x it; 58 px tall (0.6x flow 9's 97) up to a chat input grown with several lines or attachments (the bands keep their size)
   */
  chatInputWidth: { min: 280, max: 1260 },
  chatInputHeight: { min: 58, max: 320 },
  /**
   * RazorSenseSuccess's orb once it's in place, x its tuned size (light 0.6, dark 1 of the pack's): down to the dashboard's all-clear
   * card's 0.47 (the cards prototype's orb, measured: 0.32 / 0.4802 css px per orb px x its 0.7)
   */
  orbSize: { min: 0.4, max: 1.5 },
  /** RazorSenseSuccess's playbackRate, x its tuned pace: the dashboard's all-clear card's 1.725, from half to twice */
  playbackRate: { min: 0.5, max: 2 },
} as const;

const warned = new Set<string>();

/**
 * `value` held in `range`. Outside it, a development warning (once per component and prop) says what it was held at;
 * `describe` words a value for that warning (e.g. a stretch as the chat input's width in px).
 */
const holdInRange = (
  value: number,
  range: FreshRange,
  moduleName: string,
  propName: string,
  describe: (v: number) => string = String,
): number => {
  const held = Number.isFinite(value) ? Math.min(range.max, Math.max(range.min, value)) : 1;
  const key = `${moduleName}.${propName}`;
  if (held !== value && !warned.has(key)) {
    warned.add(key);
    logger({
      type: 'warn',
      moduleName,
      message: `${propName} ${describe(value)} is outside ${describe(range.min)} to ${describe(
        range.max,
      )}; it's held at ${describe(held)}.`,
    });
  }
  return held;
};

export { FRESH_RANGES, holdInRange };
export type { FreshRange };
