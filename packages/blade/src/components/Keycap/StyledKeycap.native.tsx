import React from 'react';
import styled from 'styled-components/native';
import { useReducedMotion } from 'react-native-reanimated';
import { getStyledKeycapFaceStyles, getStyledKeycapStyles } from './getStyledKeycapStyles';
import type { StyledKeycapFaceProps, StyledKeycapProps } from './getStyledKeycapStyles';
import BaseBox from '~components/Box/BaseBox';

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

export { StyledKeycap, StyledKeycapFace };
