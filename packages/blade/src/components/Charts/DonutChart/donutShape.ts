/**
 * Donut geometry shared by the web and native donut charts, so both draw the same slice: an even
 * gap between slices, every corner rounded, and a radial gradient from the hole outwards.
 *
 * Angles follow recharts: degrees, counter-clockwise from the +x axis. A point on screen is
 * `(cx + r·cos a, cy − r·sin a)`.
 */
import type { ChartColorToken } from '../utils/types';
import { DONUT_CORNER_RADIUS, DONUT_SLICE_GAP } from './tokens';

/**
 * The path for one slice, to be drawn with `DONUT_SLICE_STROKE` in the same paint as its fill. The path sits `cornerRadius` inside the slice on every side, so the
 * stroke brings it back out to the ring's edges with each corner rounded. The two straight edges
 * are parallel to the slice's boundary lines, so the gap between two slices is `gap` wide all the
 * way from the hole to the edge, not a wedge.
 *
 * A slice too narrow for its gap closes to a point at its middle angle and draws as a dot. A slice
 * that is the whole circle draws as a full ring, with no gap. Runs on the UI thread on native.
 */
const getDonutSlicePath = ({
  cx,
  cy,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  gap = DONUT_SLICE_GAP,
  cornerRadius = DONUT_CORNER_RADIUS,
}: {
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  gap?: number;
  cornerRadius?: number;
}): string => {
  'worklet';
  const span = Math.abs(endAngle - startAngle);
  if (span <= 0.001 || outerRadius <= innerRadius) return '';
  const corner = Math.max(0, Math.min(cornerRadius, (outerRadius - innerRadius) / 2));
  const outer = outerRadius - corner;
  const inner = innerRadius + corner;

  if (span >= 359.999) {
    // Two circles wound in opposite directions: the hole stays empty.
    return [
      `M ${cx + outer} ${cy}`,
      `A ${outer} ${outer} 0 1 0 ${cx - outer} ${cy}`,
      `A ${outer} ${outer} 0 1 0 ${cx + outer} ${cy}`,
      'Z',
      `M ${cx + inner} ${cy}`,
      `A ${inner} ${inner} 0 1 1 ${cx - inner} ${cy}`,
      `A ${inner} ${inner} 0 1 1 ${cx + inner} ${cy}`,
      'Z',
    ].join(' ');
  }

  const toRad = Math.PI / 180;
  const direction = endAngle >= startAngle ? 1 : -1;
  const halfSpan = (span * toRad) / 2;
  const middle = ((startAngle + endAngle) / 2) * toRad;
  // Each straight edge sits `gap / 2 + corner` from the slice's boundary line. At radius `r` that is
  // an angle of asin(distance / r), at most half the slice.
  const edgeDistance = gap / 2 + corner;
  const insetAt = (r: number): number =>
    Math.min(halfSpan, Math.asin(Math.min(1, edgeDistance / r)));
  const outerInset = insetAt(outer);
  const innerInset = insetAt(inner);
  const outerStart = middle - direction * (halfSpan - outerInset);
  const outerEnd = middle + direction * (halfSpan - outerInset);
  const innerStart = middle - direction * (halfSpan - innerInset);
  const innerEnd = middle + direction * (halfSpan - innerInset);
  const point = (r: number, a: number): string => `${cx + r * Math.cos(a)} ${cy - r * Math.sin(a)}`;
  const outerLargeArc = Math.abs(outerEnd - outerStart) > Math.PI ? 1 : 0;
  const innerLargeArc = Math.abs(innerEnd - innerStart) > Math.PI ? 1 : 0;
  // Screen y runs down, so a slice that runs clockwise on screen (angles falling) sweeps with flag 1.
  const outerSweep = direction < 0 ? 1 : 0;
  const innerSweep = direction < 0 ? 0 : 1;

  return [
    `M ${point(outer, outerStart)}`,
    `A ${outer} ${outer} 0 ${outerLargeArc} ${outerSweep} ${point(outer, outerEnd)}`,
    `L ${point(inner, innerEnd)}`,
    `A ${inner} ${inner} 0 ${innerLargeArc} ${innerSweep} ${point(inner, innerStart)}`,
    'Z',
  ].join(' ');
};

/**
 * The stroke a slice is drawn with, in the same paint as its fill: it rounds every corner by
 * `DONUT_CORNER_RADIUS`. See `getDonutSlicePath`.
 */
const DONUT_SLICE_STROKE = {
  strokeWidth: DONUT_CORNER_RADIUS * 2,
  strokeLinejoin: 'round',
} as const;

/**
 * The two stops of a slice's radial gradient. The gradient is centred on the ring with the outer
 * radius as its radius: the light stop sits at the hole (`innerRadius / outerRadius`), the colour
 * at the edge. The light end of a categorical colour is its `.subtle` step. A sequential colour
 * has no such step, so its slice stays flat.
 */
const getDonutGradientStops = ({
  innerRadius,
  outerRadius,
  colorToken,
}: {
  innerRadius: number;
  outerRadius: number;
  colorToken: ChartColorToken;
}): { offset: number; colorToken: ChartColorToken }[] => {
  const categorical = colorToken.match(/^(data\.background\.categorical\.[^.]+)\.[^.]+$/);
  const lightColorToken = categorical
    ? ((`${categorical[1]}.subtle` as unknown) as ChartColorToken)
    : colorToken;
  return [
    { offset: outerRadius > 0 ? innerRadius / outerRadius : 0, colorToken: lightColorToken },
    { offset: 1, colorToken },
  ];
};

export { getDonutSlicePath, getDonutGradientStops, DONUT_SLICE_STROKE };
