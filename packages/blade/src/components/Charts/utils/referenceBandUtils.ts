import { monotoneInterpolate } from './nullBridgeUtils';
import type { PixelPoint } from './nullBridgeUtils';
import { opacity } from '~tokens/global';
import { REFERENCE_BAND_EDGE_OPACITY } from '../CommonChartComponents/tokens';
import type { ReferenceBandLegendInfo } from '../CommonChartComponents/types';
import type { DataColorCategories } from '~tokens/theme/theme';

type BandColorToken = ReferenceBandLegendInfo['color'];

/**
 * How a band fades at its two ends, across `left`…`right` (pixels): `edgeOpacity` at both edges,
 * full strength from `start` to `end` (offsets, 0 at `left` and 1 at `right`).
 */
type BandEndFade = {
  left: number;
  right: number;
  start: number;
  end: number;
  edgeOpacity: number;
};

/**
 * Build a closed SVG `d` path for a reference band, given the upper and lower bound points in
 * pixel space (both ordered left→right, x ascending). The top edge is sampled left→right and the
 * bottom edge right→left along the monotone spline through each bound's anchors, so the band's
 * edges follow the same curve the trend line does instead of straight chords, then closed with `Z`.
 *
 * With `extendTo`, each edge also runs flat from its first point out to `extendTo.left` and from its
 * last point out to `extendTo.right`, so the band backs the whole plot (the bar chart's band).
 *
 * Shared by web (anchors parsed from Recharts' rendered bound curves via `parsePathAnchors`) and
 * native (points computed directly from the chart scales), so the band geometry matches on both.
 */
const buildBandAreaPath = (
  upper: PixelPoint[],
  lower: PixelPoint[],
  extendTo?: { left: number; right: number },
): string => {
  if (upper.length < 2 || lower.length < 2) return '';

  const upperXs = upper.map((point) => point.x);
  const upperYs = upper.map((point) => point.y);
  const lowerXs = lower.map((point) => point.x);
  const lowerYs = lower.map((point) => point.y);

  const startX = upper[0].x;
  const endX = upper[upper.length - 1].x;
  const sampleCount = Math.max(2, Math.round(Math.abs(endX - startX) / 3));
  const sampleXs = Array.from(
    { length: sampleCount + 1 },
    (_, step) => startX + (endX - startX) * (step / sampleCount),
  );

  const edge = (xs: number[], ys: number[]): PixelPoint[] => {
    const points = sampleXs.map((x) => ({ x, y: monotoneInterpolate(xs, ys, x) }));
    if (!extendTo) return points;
    return [
      { x: extendTo.left, y: points[0].y },
      ...points,
      { x: extendTo.right, y: points[points.length - 1].y },
    ];
  };

  // Top edge left → right along the upper bound, then the bottom edge right → left along the lower.
  const outline = [...edge(upperXs, upperYs), ...edge(lowerXs, lowerYs).reverse()];
  return `${outline
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`)
    .join(' ')} Z`;
};

/**
 * End fade for a band extended flat to the plot edges (the bar chart's): those stretches only
 * repeat the first and last values, so the band fades out completely over them and is at full
 * strength from its first point (`dataLeft`) to its last (`dataRight`).
 */
const getExtendedBandEndFade = (
  dataLeft: number,
  dataRight: number,
  plotLeft: number,
  plotRight: number,
): BandEndFade | null => {
  const width = plotRight - plotLeft;
  if (!(width > 0)) return null;
  const clamp = (value: number): number => Math.min(1, Math.max(0, value));
  return {
    left: plotLeft,
    right: plotRight,
    start: clamp((dataLeft - plotLeft) / width),
    end: clamp((dataRight - plotLeft) / width),
    edgeOpacity: opacity[0],
  };
};

/**
 * End fade for a band that starts and ends on real points (the line chart's). Fading to nothing
 * would hide the first and last ranges, so the ends only soften: over half the average gap between
 * points at each end, the band eases down to `REFERENCE_BAND_EDGE_OPACITY` at the edge.
 */
const getPointBandEndFade = (points: PixelPoint[]): BandEndFade | null => {
  if (points.length < 2) return null;
  const left = points[0].x;
  const right = points[points.length - 1].x;
  if (!(right > left)) return null;
  const halfGap = 1 / (2 * (points.length - 1));
  return {
    left,
    right,
    start: halfGap,
    end: 1 - halfGap,
    edgeOpacity: REFERENCE_BAND_EDGE_OPACITY,
  };
};

/**
 * The colour of a band that takes its series' colour: the faintest step of that colour, so the band
 * sits behind its bars or line instead of competing with them. The chart-wide band defaults to
 * `blue.faint` for the same reason. Gray's light steps (faint, subtle, moderate) are white or 97% white
 * and disappear, so gray takes `.intense`. A sequential colour has no faint step and is used as it is.
 */
const getSeriesBandColorToken = (seriesColorToken: BandColorToken): BandColorToken => {
  const [, , palette, hue] = seriesColorToken.split('.');
  if (palette !== 'categorical') return seriesColorToken;
  // The token types guarantee the third segment of a categorical token is one of its hues.
  const step = hue === 'gray' ? 'intense' : 'faint';
  const bandToken: BandColorToken = `data.background.categorical.${
    hue as DataColorCategories
  }.${step}`;
  return bandToken;
};

/**
 * Sanitize a dataKey into a CSS-class-safe token (nested keys like `metrics.sales` contain dots,
 * which are invalid in a single className). Shared by the ChartLine bound-line renderer and the
 * reference-band hook so both derive the same className for a given line.
 */
const sanitizeBandKey = (dataKey: string): string => dataKey.replace(/[^a-zA-Z0-9_-]/g, '-');

/**
 * className applied to a per-line band's invisible lower/upper bound line, so the reference-band
 * hook can locate the rendered curve in the SVG. Kept in sync between the renderer and the reader.
 */
const perLineBandClass = (dataKey: string, edge: 'lower' | 'upper'): string =>
  `blade-reference-band-${sanitizeBandKey(dataKey)}-${edge}`;

export {
  buildBandAreaPath,
  getExtendedBandEndFade,
  getPointBandEndFade,
  getSeriesBandColorToken,
  sanitizeBandKey,
  perLineBandClass,
};
export type { BandEndFade };
