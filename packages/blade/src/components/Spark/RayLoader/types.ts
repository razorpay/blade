import type { DataAnalyticsAttribute, TestID } from '~utils/types';
import type { StyledPropsBlade } from '~components/Box/styledProps';
import type { RaySize } from '../Ray';

type RayLoaderProps = {
  /**
   * While `true` Ray charges up and dashes, and holds the dash while the page loads. Set it to `false` when the page is ready: he
   * slides on, turns round, jumps and drops through the floor, then `onComplete` is called. It plays once per mount: once he's
   * gone, setting it back to `true` doesn't bring him back (mount it again, with a new `key`). If it turns `false` before he has
   * started (his film still loading), `onComplete` is called straight away (after his still's 400 ms fade, in sight).
   *
   * @default true
   */
  isLoading?: boolean;
  /**
   * Called once he has dropped through the floor (after `isLoading` turns `false`), so the page can take the loader's place. From
   * then on the loader renders nothing (its box goes too). Never while `isLoading` is `true`: if he can't be shown (his film didn't
   * load) it waits for `isLoading` to turn `false`. With his still up then (his film never drew him, or reduced motion), the still
   * fades out over 400 ms first, as RazorSenseLoader's does, and then it's called. Out of sight (scrolled away, a hidden container or
   * tab: nothing would see his finish or a fade) it's called at once.
   */
  onComplete?: () => void;
  /**
   * His width: `small` 38px, `medium` 48px (as on the dashboard), the same sizes as Ray's. His path across the loader's box scales
   * with the box's width.
   *
   * @default 'medium'
   */
  size?: RaySize;
  /**
   * Width of the loader's box: his path runs across it.
   *
   * @default '100%'
   */
  width?: string | number;
  /**
   * Height of the loader's box. By default it's what his charge, his jump and his drop through the floor need at his size.
   */
  height?: string | number;
  /**
   * What screen readers announce: the loader is exposed as a progress bar, as Spinner is.
   *
   * @default 'Loading'
   */
  accessibilityLabel?: string;
} & TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;

export type { RayLoaderProps };
