import React from 'react';
import styled from 'styled-components';
import { badgeHeight } from '~components/Badge/badgeTokens';
import { Text } from '~components/Typography';
import { makeBorderSize } from '~utils/makeBorderSize';
import { makeSize } from '~utils/makeSize';
import { makeSpace } from '~utils/makeSpace';

// Looks like a small neutral Badge. Badge itself is made of divs, which can't sit in a line of text.
const StyledTag = styled.span(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  verticalAlign: 'text-bottom',
  height: makeSize(badgeHeight.small),
  paddingLeft: makeSpace(theme.spacing[1] + theme.spacing[2]),
  paddingRight: makeSpace(theme.spacing[1] + theme.spacing[2]),
  borderRadius: makeBorderSize(theme.border.radius.max),
  backgroundColor: theme.colors.feedback.background.neutral.subtle,
  whiteSpace: 'nowrap',
}));

/**
 * Internal: the "Suggested" tag, in the same line of text as the option's title
 */
const SuggestedTag = ({ isMuted }: { isMuted: boolean }): React.ReactElement => (
  <StyledTag>
    <Text
      as="span"
      size="xsmall"
      weight="medium"
      color={isMuted ? 'surface.text.gray.disabled' : 'feedback.text.neutral.intense'}
    >
      Suggested
    </Text>
  </StyledTag>
);

export { SuggestedTag };
