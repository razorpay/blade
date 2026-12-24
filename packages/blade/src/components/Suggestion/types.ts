import type React from 'react';
import type { StyledPropsBlade } from '~components/Box/styledProps';
import type { IconComponent } from '~components/Icons';
import type { DataAnalyticsAttribute, TestID } from '~utils/types';

type SuggestionClick = ({ value }: { value: string }) => void;

type SuggestionProps = {
  /**
   * The prompt to show, such as "Show today's failed payments"
   */
  children: string;
  /**
   * What is sent when the suggestion is pressed. Leave it out to send the label itself.
   */
  value?: string;
  /**
   * Icon before the label. Shows only on chips (`layout="scroll"` or `"wrap"`), not on the
   * numbered rows of `layout="stack"`.
   */
  icon?: IconComponent;
  /**
   * Turns off this suggestion. `SuggestionGroup`'s `isDisabled` turns off all of them.
   */
  isDisabled?: boolean;
  /**
   * Called with the suggestion's value when it is pressed, before the group's
   * `onSuggestionClick`. Most products only need the group's handler.
   */
  onClick?: SuggestionClick;
} & TestID &
  DataAnalyticsAttribute;

type SuggestionGroupProps = {
  /**
   * The `Suggestion`s to show
   */
  children: React.ReactNode;
  /**
   * How the suggestions are laid out:
   * - `scroll`: one line of chips that scrolls sideways, such as above a chat input
   * - `wrap`: chips that flow onto more lines
   * - `stack`: numbered rows, such as under an assistant's reply
   *
   * @default 'scroll'
   */
  layout?: 'scroll' | 'wrap' | 'stack';
  /**
   * Called with the pressed suggestion's value, usually to send it as the next message
   */
  onSuggestionClick?: SuggestionClick;
  /**
   * Turns off every suggestion in the group
   */
  isDisabled?: boolean;
  /**
   * Name of the group for screen readers
   *
   * @default 'Suggested prompts'
   */
  accessibilityLabel?: string;
} & TestID &
  DataAnalyticsAttribute &
  StyledPropsBlade;

type SuggestionVariant = 'chip' | 'row';

type SuggestionContextType = {
  variant: SuggestionVariant;
  /**
   * Position in a stack, shown before the label; undefined for chips
   */
  number?: number;
  isDisabled?: boolean;
  onSuggestionClick?: SuggestionClick;
};

type SuggestionButtonProps = {
  variant: SuggestionVariant;
  isDisabled: boolean;
  onPress: () => void;
  children: React.ReactNode;
  testID?: string;
} & DataAnalyticsAttribute;

type SuggestionScrollProps = {
  children: React.ReactNode;
};

export type {
  SuggestionProps,
  SuggestionGroupProps,
  SuggestionClick,
  SuggestionVariant,
  SuggestionContextType,
  SuggestionButtonProps,
  SuggestionScrollProps,
};
