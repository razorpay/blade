import React from 'react';
import styled from 'styled-components/native';
import type { TextStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { getStyledKeycapFaceStyles, getStyledKeycapStyles } from './getStyledKeycapStyles';
import type { StyledKeycapFaceProps, StyledKeycapProps } from './getStyledKeycapStyles';
import BaseBox from '~components/Box/BaseBox';
import { isAndroid } from '~utils';

const StyledKeycap = styled(BaseBox)<StyledKeycapProps>((props) => ({
  ...getStyledKeycapStyles(props),
  display: 'flex',
  alignSelf: 'flex-start',
}));

const StyledKeycapFaceView = styled.View<StyledKeycapFaceProps>((props) =>
  getStyledKeycapFaceStyles(props),
);

// With reduced motion, a pressed key keeps its shape. Only the label colour changes.
const StyledKeycapFace = ({
  $isPressed,
  ...props
}: Omit<StyledKeycapFaceProps, 'theme'> & { children: React.ReactNode }): React.ReactElement => {
  const isReducedMotion = useReducedMotion();
  return <StyledKeycapFaceView {...props} $isPressed={$isPressed && !isReducedMotion} />;
};

// Moves the label down by the optical offset. The offset was measured on web.
// Key symbols draw in the system font: San Francisco on iOS, Roboto with its fallbacks on Android.
// Android's default font padding pushes the label off centre, so it is turned off.
const getKeycapLabelStyle = ({
  offset,
  isSymbol,
}: {
  offset: number;
  isSymbol: boolean;
}): TextStyle => ({
  transform: [{ translateY: offset }],
  ...(isSymbol && { fontFamily: isAndroid() ? 'sans-serif' : 'System' }),
  ...(isAndroid() && { includeFontPadding: false }),
});

export { StyledKeycap, StyledKeycapFace, getKeycapLabelStyle };
