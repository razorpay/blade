import {
  FUNNEL_BAND_MAX_SHARE,
  FUNNEL_CORNER_RADIUS,
  FUNNEL_CHIP_HEIGHT,
  FUNNEL_LABEL_GAP,
  FUNNEL_MIN_THICKNESS,
  FUNNEL_STAGE_GAP,
  FUNNEL_STAGE_OPACITY,
} from './tokens';

type FunnelOrientation = 'vertical' | 'horizontal';
type Point = { x: number; y: number };
type PlotArea = { x: number; y: number; width: number; height: number };

type FunnelStageLayout = {
  /** The stage's band: it eases from this stage's count to the next one's. */
  path: string;
  /** The middle of the stage, where its share and the tooltip go. */
  centre: Point;
  /** How thick the band is at its middle, across the flow. */
  thickness: number;
  /** Where the count chip goes: its right edge (vertical) or its centre (horizontal). */
  countAnchor: Point;
  /** Where the share goes when it does not fit inside the band: just past the band's edge. */
  shareOutsideAnchor: Point;
  /** Where the stage name starts (vertical) or its centre (horizontal). */
  nameAnchor: Point;
  /** The widest the stage name can be before it is shortened. */
  nameMaxWidth: number;
  /**
   * The widest the count and the share can be: the stage's length in a horizontal funnel, so they
   * never reach the next stage's. A vertical funnel gives them room of their own.
   */
  labelMaxWidth: number;
};

/**
 * The stages of a funnel as one band flowing down (vertical) or to the right (horizontal), each
 * stage easing from its own count to the next one's, with a gap between stages. The band is centred
 * across the flow. A vertical funnel keeps `countGutter` on its left for the count chips and
 * `nameGutter` on its right for the names; a horizontal one keeps a row of chips above and a row of
 * names below.
 */
const getFunnelLayout = ({
  counts,
  plot,
  orientation,
  countGutter,
  nameGutter,
}: {
  counts: number[];
  plot: PlotArea;
  orientation: FunnelOrientation;
  countGutter: number;
  nameGutter: number;
}): FunnelStageLayout[] => {
  const n = counts.length;
  const max = Math.max(0, ...counts);
  if (n === 0 || max <= 0) return [];
  const isVertical = orientation === 'vertical';

  // Across the flow: the band's widest size and its centre line.
  const bandStart = isVertical
    ? plot.x + countGutter
    : plot.y + FUNNEL_CHIP_HEIGHT + FUNNEL_LABEL_GAP / 2;
  // A vertical band is at most `FUNNEL_BAND_MAX_SHARE` of the width, so a wide box gets a funnel,
  // not a flat slab; the counts sit at its left edge and the names at its right.
  const bandSize = Math.max(
    0,
    isVertical
      ? Math.min(plot.width - countGutter - nameGutter, plot.width * FUNNEL_BAND_MAX_SHARE)
      : plot.height - FUNNEL_CHIP_HEIGHT - FUNNEL_LABEL_GAP - nameGutter,
  );
  const across = bandStart + bandSize / 2;
  // A tiny count keeps a visible sliver; no count draws nothing.
  const thicknessOf = (count: number): number =>
    count > 0 ? Math.max(FUNNEL_MIN_THICKNESS, (bandSize * count) / max) : 0;

  // Along the flow: equal lengths, with half a gap off each inner end.
  const flowStart = isVertical ? plot.y : plot.x;
  const flowLength = (isVertical ? plot.height : plot.width) / n;
  // A point at `along` (flow) and `off` (across, from the centre line).
  const at = (along: number, off: number): string =>
    isVertical ? `${across + off},${along}` : `${along},${across + off}`;

  return counts.map((count, index) => {
    const start = flowStart + index * flowLength + (index > 0 ? FUNNEL_STAGE_GAP / 2 : 0);
    const end = flowStart + (index + 1) * flowLength - (index < n - 1 ? FUNNEL_STAGE_GAP / 2 : 0);
    const middle = (start + end) / 2;
    const from = thicknessOf(count) / 2;
    // A stage with no count stays empty: it does not widen to the next stage's count.
    const to = count > 0 && index < n - 1 ? thicknessOf(counts[index + 1]) / 2 : from;
    // The funnel's two ends, the opening of the first stage and the far end of the last, get the
    // corner radius of every chart mark. It is capped so the corners never overlap.
    const cornerCap = (half: number): number =>
      Math.max(0, Math.min(FUNNEL_CORNER_RADIUS, half, (end - start) / 2));
    const startRadius = index === 0 ? cornerCap(from) : 0;
    const endRadius = index === n - 1 ? cornerCap(to) : 0;
    // One side eases from `from` to `to` with level ends, then the other side comes back.
    const path = [
      `M${at(start, -from + startRadius)}`,
      `L${at(start, from - startRadius)}`,
      `Q${at(start, from)} ${at(start + startRadius, from)}`,
      `C${at(middle, from)} ${at(middle, to)} ${at(end - endRadius, to)}`,
      `Q${at(end, to)} ${at(end, to - endRadius)}`,
      `L${at(end, -to + endRadius)}`,
      `Q${at(end, -to)} ${at(end - endRadius, -to)}`,
      `C${at(middle, -to)} ${at(middle, -from)} ${at(start + startRadius, -from)}`,
      `Q${at(start, -from)} ${at(start, -from + startRadius)}`,
      'Z',
    ].join(' ');
    const centre = isVertical ? { x: across, y: middle } : { x: middle, y: across };
    return {
      path,
      centre,
      thickness: from + to,
      shareOutsideAnchor: isVertical
        ? { x: across + (from + to) / 2 + FUNNEL_LABEL_GAP / 2, y: middle }
        : { x: middle, y: across + (from + to) / 2 + FUNNEL_LABEL_GAP },
      countAnchor: isVertical
        ? { x: plot.x + countGutter - FUNNEL_LABEL_GAP, y: middle }
        : { x: middle, y: plot.y + FUNNEL_CHIP_HEIGHT / 2 },
      nameAnchor: isVertical
        ? { x: bandStart + bandSize + FUNNEL_LABEL_GAP, y: middle }
        : { x: middle, y: plot.y + plot.height - nameGutter / 2 },
      nameMaxWidth: isVertical
        ? Math.max(0, plot.x + plot.width - (bandStart + bandSize + FUNNEL_LABEL_GAP))
        : Math.max(0, flowLength - FUNNEL_LABEL_GAP),
      labelMaxWidth: isVertical ? Infinity : Math.max(0, end - start),
    };
  });
};

/**
 * The opacity of a stage: each stage a step deeper of the funnel's colour, the first at the lightest
 * step and the last at full. The steps spread over the stages, so a short funnel uses fewer of them.
 */
const getFunnelStageOpacity = ({
  index,
  count,
  colorScheme,
}: {
  index: number;
  count: number;
  colorScheme: 'light' | 'dark';
}): number => {
  const steps = FUNNEL_STAGE_OPACITY[colorScheme];
  if (count <= 1) return steps[steps.length - 1];
  return steps[Math.round((index * (steps.length - 1)) / (count - 1))];
};

export { getFunnelLayout, getFunnelStageOpacity };
export type { FunnelOrientation, FunnelStageLayout, PlotArea };
