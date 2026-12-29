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
 * One slice: its path, and the width of the stroke to draw it with, in the same paint as its fill.
 * The path sits `cornerRadius` inside the slice on every side, so the stroke brings it back out to
 * the ring's edges with each corner rounded. The two straight edges are parallel to the slice's
 * boundary lines, so the gap between two slices is `gap` wide all the way from the hole to the edge,
 * not a wedge.
 *
 * A slice too thin for its gap and corners at the hole gets a smaller gap, corners and stroke, all in
 * the same proportion, so it never crosses into the next slice. A slice that is the whole circle
 * draws as a full ring, with no gap. Runs on the UI thread on native.
 */
const getDonutSlice = ({
  cx,
  cy,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  ...sizes
}: {
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
  gap?: number;
  cornerRadius?: number;
}): { d: string; strokeWidth: number } => {
  'worklet';
  // Not default parameters: on the UI thread reanimated only unpacks these constants on the first line
  // of the body, after default parameters have run, so a default that uses one crashes the app.
  const gap = sizes.gap ?? DONUT_SLICE_GAP;
  const cornerRadius = sizes.cornerRadius ?? DONUT_CORNER_RADIUS;
  const span = Math.abs(endAngle - startAngle);
  if (span <= 0.001 || outerRadius <= innerRadius) return { d: '', strokeWidth: 0 };
  const toRad = Math.PI / 180;
  const halfSpan = (span * toRad) / 2;
  const fullCorner = Math.max(0, Math.min(cornerRadius, (outerRadius - innerRadius) / 2));
  // The slice is narrowest at the inner arc, `2·r·sin(halfSpan)` wide. `fit` is the largest share of
  // the gap and corners, up to all of them, that fits there. The arc's radius grows with the corner.
  const halfSine = Math.sin(Math.min(halfSpan, Math.PI / 2));
  const fit = Math.min(1, (2 * innerRadius * halfSine) / (gap + 2 * fullCorner * (1 - halfSine)));
  const corner = fullCorner * fit;
  const strokeWidth = corner * 2;
  const outer = outerRadius - corner;
  const inner = innerRadius + corner;

  if (span >= 359.999) {
    // Two circles wound in opposite directions: the hole stays empty.
    const d = [
      `M ${cx + outer} ${cy}`,
      `A ${outer} ${outer} 0 1 0 ${cx - outer} ${cy}`,
      `A ${outer} ${outer} 0 1 0 ${cx + outer} ${cy}`,
      'Z',
      `M ${cx + inner} ${cy}`,
      `A ${inner} ${inner} 0 1 1 ${cx - inner} ${cy}`,
      `A ${inner} ${inner} 0 1 1 ${cx + inner} ${cy}`,
      'Z',
    ].join(' ');
    return { d, strokeWidth };
  }

  const direction = endAngle >= startAngle ? 1 : -1;
  const middle = ((startAngle + endAngle) / 2) * toRad;
  // Each straight edge sits `gap / 2 + corner` from the slice's boundary line. At radius `r` that is
  // an angle of asin(distance / r), at most half the slice.
  const edgeDistance = (gap * fit) / 2 + corner;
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

  const d = [
    `M ${point(outer, outerStart)}`,
    `A ${outer} ${outer} 0 ${outerLargeArc} ${outerSweep} ${point(outer, outerEnd)}`,
    `L ${point(inner, innerEnd)}`,
    `A ${inner} ${inner} 0 ${innerLargeArc} ${innerSweep} ${point(inner, innerStart)}`,
    'Z',
  ].join(' ');
  return { d, strokeWidth };
};

/**
 * The light end of a slice's fade, which its legend swatch shares. For a categorical colour it is the
 * `.subtle` step. The two lightest steps end at `.faint` instead: `.subtle` fades to it, and `.faint`
 * stays flat, as no step is lighter. A sequential colour has no such steps, so it stays flat.
 */
const getDonutLightColorToken = <Token extends ChartColorToken>(colorToken: Token): Token => {
  const [, hue, step] = colorToken.match(/^(data\.background\.categorical\.[^.]+)\.([^.]+)$/) ?? [];
  const lightStep = step === 'faint' || step === 'subtle' ? 'faint' : 'subtle';
  return hue ? ((`${hue}.${lightStep}` as unknown) as Token) : colorToken;
};

/**
 * The two stops of a slice's radial gradient. The gradient is centred on the ring with the outer
 * radius as its radius: the light stop sits at the hole (`innerRadius / outerRadius`), the colour
 * at the edge.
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
  return [
    {
      offset: outerRadius > 0 ? innerRadius / outerRadius : 0,
      colorToken: getDonutLightColorToken(colorToken),
    },
    { offset: 1, colorToken },
  ];
};

export { getDonutSlice, getDonutGradientStops, getDonutLightColorToken };
