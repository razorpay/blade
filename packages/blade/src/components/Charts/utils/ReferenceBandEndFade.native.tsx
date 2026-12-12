import React from 'react';
import { LinearGradient, Mask, Rect, Stop } from 'react-native-svg';
import type { BandEndFade } from './referenceBandUtils';

/**
 * A mask that fades a reference band at its two ends, as `fade` describes, as on web. Goes in
 * `<Defs>`; the band applies it with `mask="url(#id)"`.
 */
const ReferenceBandEndFade = ({
  id,
  fade,
}: {
  id: string;
  fade: BandEndFade;
}): React.ReactElement => (
  <>
    <LinearGradient
      id={`${id}-ramp`}
      gradientUnits="userSpaceOnUse"
      x1={fade.left}
      x2={fade.right}
      y1={0}
      y2={0}
    >
      <Stop offset={0} stopColor="white" stopOpacity={fade.edgeOpacity} />
      <Stop offset={fade.start} stopColor="white" stopOpacity={1} />
      <Stop offset={fade.end} stopColor="white" stopOpacity={1} />
      <Stop offset={1} stopColor="white" stopOpacity={fade.edgeOpacity} />
    </LinearGradient>
    <Mask
      id={id}
      maskUnits="userSpaceOnUse"
      x={fade.left}
      y={0}
      width={fade.right - fade.left}
      height="100%"
    >
      <Rect
        x={fade.left}
        y={0}
        width={fade.right - fade.left}
        height="100%"
        fill={`url(#${id}-ramp)`}
      />
    </Mask>
  </>
);

export { ReferenceBandEndFade };
