import type { RazorSenseDrawProps } from '../RazorSenseEngine/drawProps';

type RazorSenseSuccessProps = {
  /**
   * Text under the badge (Blade's large heading), coming in as the badge pops in; any text. Without it, the badge alone. Ignored
   * with `showBadge={false}`.
   */
  label?: string;
  /**
   * What screen readers announce: the badge is exposed as an image with this name. As the badge pops in, its `label` (or this,
   * without one) is announced politely. With `showBadge={false}` it's decorative (hidden from screen readers): the screen's own
   * badge says what succeeded.
   * @default 'Success'
   */
  accessibilityLabel?: string;
  /**
   * Whether it ends on Blade's success badge. With `false` there's no badge, check or label of its own: the orb rises, draws its
   * white tick, then shrinks and fades out with its tick, and nothing is left (a screen with its own badge, such as a card, brings
   * it in at `onSettle`). It keeps its 80 px place in the layout, where the badge would be. `orbSize` still applies.
   * @default true
   */
  showBadge?: boolean;
  /**
   * Called once the orb's white tick has landed (about 2.2 seconds in, at `playbackRate` 1), as Blade's badge is about to pop in: a screen
   * bringing in its own badge (`showBadge={false}`) starts it here. Where the orb doesn't play (reduced motion, or it can't animate),
   * called at once.
   */
  onSettle?: () => void;
  /**
   * Called once it has played out (about 5 seconds at `playbackRate` 1: the orb rises, Blade's success badge pops in where it is, its tick
   * turns into the badge's check and its label comes in). The badge and label stay. With `showBadge={false}`, once the orb has gone
   * (about 3.4 seconds), and at once where the orb doesn't play. It plays once per mount: mount it again, with a new `key`, to play
   * it again.
   */
  onComplete?: () => void;
  /**
   * The orb's size once it has risen into place, x its tuned size (light and dark are each tuned their own): it still rises in as
   * big as tuned and settles to this, the white tick over it with it. A card where the orb sits under a smaller badge uses less: the
   * dashboard's all-clear card uses 0.47. Held between 0.4 and 1.5. Read as it starts playing.
   * @default 1
   */
  orbSize?: number;
  /**
   * How fast the whole piece plays, x its tuned pace (1 normal, 0.5 half speed, 2 double), as `RazorSense`'s `playbackRate` and the
   * web's `Animation.playbackRate`: the orb's rise, its tick, Blade's badge and its label, and with them `onSettle` and `onComplete`
   * (at 2, each comes in half the time). The dashboard's all-clear card plays it at 1.725. Held between 0.5 and 2. Read as it starts
   * playing. With reduced motion nothing plays, so it doesn't apply.
   * @default 1
   */
  playbackRate?: number;
  /**
   * Holds the orb, and with it the badge, its label, `onSettle` and `onComplete`: they come when it plays again. Where the orb can't
   * play, the badge that pops in alone is held the same way. With reduced motion, or with no badge where the orb can't play, nothing
   * plays: `onSettle` and `onComplete` come at once, so a screen can show its own badge.
   * @default false
   */
  isPaused?: boolean;
  /**
   * Called once its orb is showing: its first frame drawn on the GPU. Not called when it can't animate or with reduced motion:
   * then the badge shows alone (with `showBadge={false}`, nothing shows).
   * Called once per mount: not again after a colour-scheme change (the orb plays once).
   */
  onLoad?: () => void;
  /**
   * Called when it can't animate: no WebGL2, a GPU that only draws on the CPU (a software renderer), its engine failed to load, its
   * first frame didn't come, or the browser took its GPU context back. Blade's success badge and its check pop in alone instead.
   */
  onError?: (error: Error) => void;
} & Omit<RazorSenseDrawProps, 'isPaused' | 'scale' | 'onLoad' | 'onError'>;

export type { RazorSenseSuccessProps };
