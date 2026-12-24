import React from 'react';
import type { BandEndFade } from './referenceBandUtils';

/**
 * A mask that fades a reference band at its two ends, as `fade` describes. Goes in `<defs>`; the
 * band applies it with `mask="url(#id)"`.
 */
const ReferenceBandEndFade = ({
  id,
  fade,
}: {
  id: string;
  fade: BandEndFade;
}): React.ReactElement => (
  <>
    <linearGradient
      id={`${id}-ramp`}
      gradientUnits="userSpaceOnUse"
      x1={fade.left}
      x2={fade.right}
      y1={0}
      y2={0}
    >
      <stop offset={0} stopColor="white" stopOpacity={fade.edgeOpacity} />
      <stop offset={fade.start} stopColor="white" stopOpacity={1} />
      <stop offset={fade.end} stopColor="white" stopOpacity={1} />
      <stop offset={1} stopColor="white" stopOpacity={fade.edgeOpacity} />
    </linearGradient>
    <mask
      id={id}
      maskUnits="userSpaceOnUse"
      x={fade.left}
      y={0}
      width={fade.right - fade.left}
      height="100%"
    >
      <rect
        x={fade.left}
        y={0}
        width={fade.right - fade.left}
        height="100%"
        fill={`url(#${id}-ramp)`}
      />
    </mask>
  </>
);

export { ReferenceBandEndFade };
