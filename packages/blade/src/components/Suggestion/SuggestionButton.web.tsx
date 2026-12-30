import React from 'react';
import styled from 'styled-components';
import {
  getSuggestionColor as getColor,
  suggestionChipHeight,
  suggestionColors,
  suggestionMotion,
} from './suggestionTokens';
import type { SuggestionButtonProps, SuggestionVariant } from './types';
import { getFocusRingStyles } from '~utils/getFocusRingStyles';
import getIn from '~utils/lodashButBetter/get';
import { makeMotionTime } from '~utils/makeMotionTime';
import { makeSize } from '~utils/makeSize';
import { castWebType } from '~utils';
import { makeAnalyticsAttribute } from '~utils/makeAnalyticsAttribute';
import { metaAttribute, MetaConstants } from '~utils/metaAttribute';

const StyledSuggestionButton = styled.button<{
  $variant: SuggestionVariant;
  $isDisabled: boolean;
}>(({ theme, $variant, $isDisabled }) => {
  const colors = suggestionColors[$variant];
  const state = $isDisabled ? 'disabled' : 'default';
  const isChip = $variant === 'chip';
  return {
    display: 'flex',
    alignItems: 'center',
    flexShrink: 0,
    margin: 0,
    width: isChip ? undefined : '100%',
    height: isChip ? makeSize(suggestionChipHeight) : undefined,
    padding: isChip
      ? `${makeSize(theme.spacing[2])} ${makeSize(theme.spacing[3])}`
      : makeSize(theme.spacing[3]),
    textAlign: 'left',
    font: 'inherit',
    color: 'inherit',
    borderStyle: 'solid',
    // rows have no border, so they keep Figma's height
    borderWidth: isChip ? makeSize(theme.border.width.thin) : 0,
    borderColor: getColor(theme, colors.border[state]),
    borderRadius: makeSize(theme.border.radius.small),
    backgroundColor: getColor(theme, colors.background[state]),
    cursor: $isDisabled ? 'not-allowed' : 'pointer',
    transitionProperty: 'background-color',
    transitionDuration: castWebType(makeMotionTime(getIn(theme.motion, suggestionMotion.duration))),
    transitionTimingFunction: castWebType(getIn(theme.motion, suggestionMotion.easing)),
    ...(!$isDisabled && {
      '&:hover': {
        backgroundColor: getColor(theme, colors.background.hover),
      },
    }),
    '&:focus-visible': {
      ...getFocusRingStyles({ theme }),
    },
  };
});

/**
 * Internal: the pressable part of a suggestion, a real button styled as a chip or a row
 */
const SuggestionButton = ({
  variant,
  isDisabled,
  onPress,
  children,
  testID,
  ...rest
}: SuggestionButtonProps): React.ReactElement => (
  <StyledSuggestionButton
    type="button"
    $variant={variant}
    $isDisabled={isDisabled}
    disabled={isDisabled}
    onClick={onPress}
    {...metaAttribute({ name: MetaConstants.Suggestion, testID })}
    {...makeAnalyticsAttribute(rest)}
  >
    {children}
  </StyledSuggestionButton>
);

export { SuggestionButton };
