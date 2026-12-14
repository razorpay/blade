import type { StyledPropsBlade } from '~components/Box/styledProps';
import type { DataAnalyticsAttribute, TestID } from '~utils/types';

type KeycapProps = {
  /**
   * The label on the key. For example `K` or `Esc`.
   */
  children: string;
  /**
   * Sets the size of the key. Heights are 14, 16, 20 and 24px.
   *
   * @default 'medium'
   */
  size?: 'xsmall' | 'small' | 'medium' | 'large';
  /**
   * Shows the key as pressed. Pass it from your own key handler, Keycap adds no key listeners.
   *
   * @default false
   */
  isPressed?: boolean;
  /**
   * Use `white` on dark surfaces such as a Tooltip.
   *
   * @default 'default'
   */
  color?: 'default' | 'white';
} & TestID &
  StyledPropsBlade &
  DataAnalyticsAttribute;

type KeyboardShortcutProps = {
  /**
   * Key names of the shortcut.
   *
   * `mod`, `alt`, `shift`, `ctrl`, `enter`, `esc`, `delete`, `backspace`, `tab`, `up`, `down`,
   * `left` and `right` render as the platform's label (for example `mod` is ⌘ on Mac and Ctrl on Windows).
   * Any other string renders as given.
   *
   * Modifiers show first, in the OS order: ⌃ ⌥ ⇧ ⌘ on Mac, Ctrl Alt Shift on Windows.
   * Other keys keep the order given.
   *
   * @example ['mod', 'k']
   */
  keys: string[];
  /**
   * Sets which labels to use. `auto` uses Mac labels on Apple devices and Windows labels everywhere else.
   *
   * @default 'auto'
   */
  platform?: 'auto' | 'mac' | 'windows';
  /**
   * Key names from `keys` to show as pressed. Pass them from your own key handler.
   *
   * @default []
   */
  pressedKeys?: string[];
  /**
   * Sets the size of each key.
   *
   * @default 'medium'
   */
  size?: KeycapProps['size'];
  /**
   * Use `white` on dark surfaces such as a Tooltip.
   *
   * @default 'default'
   */
  color?: KeycapProps['color'];
} & TestID &
  StyledPropsBlade &
  DataAnalyticsAttribute;

type KeycapSize = NonNullable<KeycapProps['size']>;
type KeycapColor = NonNullable<KeycapProps['color']>;
type KeyboardPlatform = Exclude<NonNullable<KeyboardShortcutProps['platform']>, 'auto'>;

export type { KeycapProps, KeyboardShortcutProps, KeycapSize, KeycapColor, KeyboardPlatform };
