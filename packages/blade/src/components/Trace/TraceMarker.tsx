import React from 'react';
import { traceMarkerGeometry } from './traceTokens';
import { TraceMarkerSpin } from './TraceMarkerSpin';
import type { TraceMarkerStatus } from './types';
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
  dotRadius,
  ringRadius,
  ringStrokeWidth,
  runningArcDegrees,
  pendingDashCount,
  pendingDashRatio,
} = traceMarkerGeometry;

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

const ring = {
  cx: String(center),
  cy: String(center),
  r: String(ringRadius),
  fill: 'none',
  strokeWidth: String(ringStrokeWidth),
};

const dotColor = {
  completed: 'interactive.background.primary.default',
  waiting: 'feedback.icon.notice.intense',
  error: 'feedback.icon.negative.intense',
  thought: 'interactive.background.neutral.disabled',
} as const;

const TraceMarkerShape = ({ status }: { status: TraceMarkerStatus }): React.ReactElement => {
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
  if (status === 'interrupted') {
    return <Circle {...ring} stroke={color('surface.icon.gray.muted')} />;
  }
  if (status === 'running') {
    return (
      <>
        <Circle {...ring} stroke={color('surface.border.gray.muted')} />
        <Path
          d={runningArcPath}
          fill="none"
          stroke={color('interactive.background.primary.default')}
          strokeWidth={ring.strokeWidth}
          strokeLinecap="round"
        />
      </>
    );
  }
  return <Circle cx={ring.cx} cy={ring.cy} r={String(dotRadius)} fill={color(dotColor[status])} />;
};

/**
 * Internal: the status shape at the start of a trace step. Decorative; the step's text carries the
 * meaning for screen readers.
 */
const TraceMarker = ({
  status,
  isPaused = false,
}: {
  status: TraceMarkerStatus;
  /**
   * Stops the running marker from turning while it can't be seen, such as in a folded `Trace`
   */
  isPaused?: boolean;
}): React.ReactElement => {
  const size = makeSize(boxSize);
  const shape = (
    <Svg width={size} height={size} viewBox={`0 0 ${boxSize} ${boxSize}`} fill="none">
      <TraceMarkerShape status={status} />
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
        <TraceMarkerSpin isPaused={isPaused}>{shape}</TraceMarkerSpin>
      ) : (
        shape
      )}
    </BaseBox>
  );
};

export { TraceMarker };
