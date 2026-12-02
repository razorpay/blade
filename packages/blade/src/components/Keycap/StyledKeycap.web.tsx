import type React from 'react';
import styled from 'styled-components';
import { getStyledKeycapFaceStyles, getStyledKeycapStyles } from './getStyledKeycapStyles';
import type { StyledKeycapFaceProps, StyledKeycapProps } from './getStyledKeycapStyles';
import { keycapHeight } from './keycapTokens';
import BaseBox from '~components/Box/BaseBox';
import { makeBorderSize } from '~utils/makeBorderSize';
import { makeSize } from '~utils/makeSize';

const StyledKeycap = styled(BaseBox).attrs({ as: 'kbd' })<StyledKeycapProps>((props) => ({
  ...getStyledKeycapStyles(props),
  display: 'inline-flex',
  verticalAlign: 'middle',
}));

const StyledKeycapFace = styled.span<StyledKeycapFaceProps>((props) => ({
  ...getStyledKeycapFaceStyles(props),
  boxSizing: 'border-box',
  whiteSpace: 'nowrap',
  // With reduced motion, a pressed key keeps its shape. Only the label colour changes.
  ...(props.$isPressed && {
    '@media (prefers-reduced-motion: reduce)': {
      height: makeSize(keycapHeight[props.$size]),
      borderBottomWidth: makeBorderSize(props.theme.border.width.thicker),
    },
  }),
}));

// Blade has no token for the system font. Key symbols use it because it draws them cleanly
// and at the weight of the code font's letters.
const systemFontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI Symbol", "Segoe UI", sans-serif';

// Moves the label down by the optical offset, and draws key symbols in the system font.
// The face is a flex box, so the label can take a transform.
const getKeycapLabelStyle = ({
  offset,
  isSymbol,
}: {
  offset: number;
  isSymbol: boolean;
}): React.CSSProperties => ({
  ...(offset && { transform: `translateY(${offset}px)` }),
  ...(isSymbol && { fontFamily: systemFontFamily }),
});

export { StyledKeycap, StyledKeycapFace, getKeycapLabelStyle };
