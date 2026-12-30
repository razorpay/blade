import type React from 'react';
import type { StyledPropsBlade } from '~components/Box/styledProps';
import type { DataAnalyticsAttribute, TestID } from '~utils/types';

type CodeBlockProps = {
  /**
   * The code to show, as plain text. Line breaks start new lines; spaces are kept.
   */
  code: string;
  /**
   * Name shown in the header, such as a file name ("refund.json") or "Tool error".
   */
  title?: string;
  /**
   * Language shown at the end of the header, such as "json" or "text". It is a label only; the
   * code is not coloured by language.
   */
  language?: string;
  /**
   * `small` is for tight spaces such as an opened Trace step; `medium` has roomier padding and a
   * larger title. The code is the same size in both.
   *
   * @default 'medium'
   */
  size?: 'small' | 'medium';
  /**
   * `negative` turns the block red, for errors and failed output.
   *
   * @default 'neutral'
   */
  color?: 'neutral' | 'negative';
  /**
   * Shows line numbers to the left of the code.
   *
   * @default true
   */
  showLineNumbers?: boolean;
  /**
   * Shows the header with the title, the language and the copy button.
   *
   * @default true
   */
  showHeader?: boolean;
  /**
   * Called after someone presses copy.
   *
   * On web, the code is copied to the clipboard before this is called. Where the browser gives
   * no clipboard, such as a page not served over https, the copy button hides. On React Native, Blade
   * has no clipboard library, so the copy button only shows when `onCopy` is set, and the product
   * copies the code here.
   */
  onCopy?: ({ code }: { code: string }) => void;
} & TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;

type CodeBlockCopy = {
  /**
   * Whether the copy button can work on this platform with the given props
   */
  canCopy: boolean;
  /**
   * True for a moment after copying, to show a check mark
   */
  isCopied: boolean;
  copy: () => void;
};

type CodeBlockScrollProps = {
  children: React.ReactNode;
};

export type { CodeBlockProps, CodeBlockCopy, CodeBlockScrollProps };
