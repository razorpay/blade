import React from 'react';
import { checklistMarkerGeometry } from './queueTokens';
import { ChecklistMarkerSpin } from './ChecklistMarkerSpin';
import type { QueueItemStatus } from './types';
import { Svg, Circle, Path } from '~components/Icons/_Svg';
import { useTheme } from '~components/BladeProvider';
import BaseBox from '~components/Box/BaseBox';
import getIn from '~utils/lodashButBetter/get';
import type { DotNotationToken } from '~utils/lodashButBetter/get';
import type { Colors } from '~tokens/theme/theme';
import { makeSize } from '~utils/makeSize';
import { makeAccessible } from '~utils/makeAccessible';

const {
  boxSize,
  center,
  ringRadius,
  ringStrokeWidth,
  runningArcDegrees,
  pendingDashCount,
  pendingDashRatio,
  interruptedRingRadius,
  interruptedRingStrokeWidth,
  interruptedDotRadius,
  interruptedDotCenters,
} = checklistMarkerGeometry;

const pointOnRing = (degrees: number): string => {
  // 0 degrees is 12 o'clock, going clockwise
  const radians = ((degrees - 90) * Math.PI) / 180;
  const x = center + ringRadius * Math.cos(radians);
  const y = center + ringRadius * Math.sin(radians);
  return `${Number(x.toFixed(3))} ${Number(y.toFixed(3))}`;
};

const arcPath = (fromDegrees: number, toDegrees: number): string =>
  `M ${pointOnRing(fromDegrees)} A ${ringRadius} ${ringRadius} 0 ${
    toDegrees - fromDegrees > 180 ? 1 : 0
  } 1 ${pointOnRing(toDegrees)}`;

// Short arcs instead of a dashed stroke, since the shared Svg primitives draw the same on web and
// native without stroke-dasharray
const pendingRingPath = Array.from({ length: pendingDashCount }, (_, index) => {
  const slot = 360 / pendingDashCount;
  const start = index * slot;
  return arcPath(start, start + slot * pendingDashRatio);
}).join(' ');

const runningArcPath = arcPath(0, runningArcDegrees);

// Blade's check icon, drawn into the 12px circle as Figma's _Checklist Marker has it
const checkPath =
  'M8.90237 3.7643C9.03254 3.89447 9.03254 4.10553 8.90237 4.2357L5.2357 7.90237C5.10553 8.03254 4.89447 8.03254 4.7643 7.90237L3.09763 6.2357C2.96746 6.10553 2.96746 5.89447 3.09763 5.7643C3.22781 5.63412 3.43886 5.63412 3.56904 5.7643L5 7.19526L8.43096 3.7643C8.56114 3.63412 8.77219 3.63412 8.90237 3.7643Z';

const ring = {
  cx: String(center),
  cy: String(center),
  r: String(ringRadius),
  fill: 'none',
  strokeWidth: String(ringStrokeWidth),
};

const ChecklistMarkerShape = ({ status }: { status: QueueItemStatus }): React.ReactElement => {
  const { theme } = useTheme();
  const color = (token: DotNotationToken<Colors>): string => getIn(theme.colors, token);

  if (status === 'pending') {
    return (
      <Path
        d={pendingRingPath}
        fill="none"
        stroke={color('surface.icon.gray.disabled')}
        strokeWidth={ring.strokeWidth}
      />
    );
  }
  if (status === 'running') {
    return (
      <>
        <Circle {...ring} stroke={color('surface.border.gray.normal')} />
        <Path
          d={runningArcPath}
          fill="none"
          stroke={color('interactive.background.primary.default')}
          strokeWidth={ring.strokeWidth}
        />
      </>
    );
  }
  if (status === 'interrupted') {
    const grey = color('surface.icon.gray.muted');
    return (
      <>
        <Circle
          {...ring}
          r={String(interruptedRingRadius)}
          strokeWidth={String(interruptedRingStrokeWidth)}
          stroke={grey}
        />
        {interruptedDotCenters.map((cx) => (
          <Circle
            key={cx}
            cx={String(cx)}
            cy={ring.cy}
            r={String(interruptedDotRadius)}
            fill={grey}
          />
        ))}
      </>
    );
  }
  return (
    <>
      <Circle
        cx={ring.cx}
        cy={ring.cy}
        r={String(center)}
        fill={color('surface.icon.gray.disabled')}
      />
      <Path
        d={checkPath}
        fill={color('surface.icon.staticWhite.normal')}
        fillRule="evenodd"
        clipRule="evenodd"
      />
    </>
  );
};

/**
 * Internal: the checklist shape at the start of a queue or plan step: a dashed ring to do, a
 * turning arc in progress, a circle with three dots where the agent was cut off, and a grey
 * circle with a check when done. Decorative; the step reads its status to screen readers in words.
 */
const ChecklistMarker = ({
  status,
  isPaused = false,
}: {
  status: QueueItemStatus;
  /**
   * Stops the running marker from turning while it can't be seen, such as in a folded `Plan`
   */
  isPaused?: boolean;
}): React.ReactElement => {
  const size = makeSize(boxSize);
  const shape = (
    <Svg width={size} height={size} viewBox={`0 0 ${boxSize} ${boxSize}`} fill="none">
      <ChecklistMarkerShape status={status} />
    </Svg>
  );

  return (
    <BaseBox
      width={size}
      height={size}
      display="flex"
      flexShrink={0}
      {...makeAccessible({ hidden: true })}
    >
      {status === 'running' ? (
        <ChecklistMarkerSpin isPaused={isPaused}>{shape}</ChecklistMarkerSpin>
      ) : (
        shape
      )}
    </BaseBox>
  );
};

export { ChecklistMarker };
