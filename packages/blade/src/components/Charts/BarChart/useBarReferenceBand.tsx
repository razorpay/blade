import React, { useState, useMemo, useLayoutEffect, isValidElement } from 'react';
import getIn from '~utils/lodashButBetter/get';
import { useTheme } from '~components/BladeProvider';
import { getComponentId } from '~utils/isValidAllowedChildren';
import type {
  ChartReferenceBandProps,
  ReferenceBandLegendInfo,
  DataColorMapping,
} from '../CommonChartComponents/types';
import {
  componentId as commonComponentIds,
  REFERENCE_BAND_DEFAULT_COLOR,
  REFERENCE_BAND_DEFAULT_NAME,
  REFERENCE_BAND_FILL_OPACITY,
  REFERENCE_BAND_TOP_OPACITY,
  REFERENCE_BAND_BOTTOM_OPACITY,
  REFERENCE_BAND_LOWER_CLASS,
  REFERENCE_BAND_UPPER_CLASS,
  REFERENCE_BAND_LAYER_CLASS,
} from '../CommonChartComponents/tokens';
import { parsePathAnchors, getDefinedNumericPoints } from '../utils/nullBridgeUtils';
import type { PixelPoint } from '../utils/nullBridgeUtils';
import {
  buildBandAreaPath,
  getExtendedBandEndFade,
  getSeriesBandColorToken,
  perLineBandClass,
} from '../utils/referenceBandUtils';
import type { BandEndFade } from '../utils/referenceBandUtils';
import { ReferenceBandEndFade } from '../utils/ReferenceBandEndFade';
import { useGradientNamespace } from '../utils/useGradientNamespace';
import {
  componentIds,
  BAND_HIGHLIGHT_OPACITY,
  barSeriesClass,
  BAR_RANGE_DEFAULT_NAME,
} from './tokens';
import type { ChartBarProps } from './types';
import { logger } from '~utils/logger';

type ChartData = { [key: string]: unknown };

/**
 * One band to draw. `lowerClass` / `upperClass` are the classNames of the invisible bound series
 * whose rendered geometry supplies the y pixels. `hoverOnly` bands are revealed only while their
 * bar is hovered — several grouped bars can each declare a range without the bands piling up.
 */
type BandSource = {
  id: string;
  lowerClass: string;
  upperClass: string;
  /**
   * The range's data keys. Kept alongside the derived classNames because the rendered bound path
   * only contains the *defined* points — mapping an anchor back to its data row needs the key, not
   * just the class.
   */
  lowerDataKey: string;
  upperDataKey: string;
  name: string;
  colorToken: ReferenceBandLegendInfo['color'];
  fillColor: string;
  showLegend: boolean;
  hoverOnly: boolean;
};

type BandGeometry = {
  id: string;
  d: string;
  fillColor: string;
  /** The flat stretches before the band's first bar and after its last fade out to the plot edges. */
  endFade: BandEndFade | null;
};

type UseBarReferenceBandResult = {
  hasReferenceBand: boolean;
  renderReferenceBands: () => React.ReactElement | null;
  referenceBandLegendInfos: ReferenceBandLegendInfo[];
};

type UseBarReferenceBandArgs = {
  /** `ChartBarWrapper`'s children, scanned for the bands they declare. */
  children: React.ReactNode;
  data: ChartData[];
  /** The measurable chart container — band geometry is read out of its rendered DOM. */
  containerRef: React.RefObject<HTMLDivElement | null>;
  dataColorMapping: DataColorMapping;
  /** Which series is hovered, i.e. which per-bar band is revealed. */
  hoveredDataKey: string | null;
  /** Which category is hovered, i.e. where the shaded column sits. */
  hoveredBarIndex: number | null;
  /** Series still visible after legend toggles; a toggle re-lays out every remaining bar. */
  selectedDataKeys: string[] | undefined;
  layout: 'horizontal' | 'vertical';
};

const geomsEqual = (a: BandGeometry[], b: BandGeometry[]): boolean =>
  a.length === b.length &&
  a.every((item, index) => {
    const other = b[index];
    // `endFade` comes from the same points and plot edges as `d`, so equal paths mean equal fades.
    return item.id === other.id && item.d === other.d && item.fillColor === other.fillColor;
  });

/**
 * Centre x of every bar rendered for one bar series, indexed by data row.
 *
 * The series is found by its `barSeriesClass` rather than by position, so toggling another series
 * off in the legend (which renders no group at all) can't shift the lookup onto the wrong bars.
 *
 * One centre per `.recharts-bar-rectangle` group, in document order. `ChartBar`'s custom shape
 * draws each bar as a rounded path, and puts recharts' box for the bar on its group as
 * `data-bar-x` and `data-bar-width`, for an empty bar too. The centre is read from those, not from
 * the path, which is cut short by the stack gap. Position `i` must be data row `i`: recharts emits a
 * rectangle for every row, including null ones (they get `height = 0`, see `Bar.js`), so that
 * correspondence holds.
 */
const getBarCentres = (surface: Element, dataKey: string): number[] | null => {
  const series = surface.querySelector(`.${barSeriesClass(dataKey)}`);
  if (!series) return null;
  const centres = Array.from(series.querySelectorAll<SVGGElement>('.recharts-bar-rectangle'))
    .map((group) => {
      const bar = group.querySelector('[data-bar-x]');
      const x = Number(bar?.getAttribute('data-bar-x'));
      const width = Number(bar?.getAttribute('data-bar-width'));
      return Number.isFinite(x) && Number.isFinite(width) ? x + width / 2 : NaN;
    })
    .filter((centre) => Number.isFinite(centre));
  return centres.length > 0 ? centres : null;
};

/**
 * Closed outline for a band: the upper bounds left→right, then the lower bounds right→left.
 *
 * Both edges are flat-extended to the plot's left and right edges so the band reads as a continuous
 * backdrop behind the bars rather than stopping at the first and last bar centre. Between the bars
 * the edges follow the same monotone curve as the line chart's band: smooth, through every bound,
 * never past one. A band with a single point has nothing to curve between and stays a flat strip.
 */
const buildBarBandPath = (
  upper: PixelPoint[],
  lower: PixelPoint[],
  plotLeft: number,
  plotRight: number,
): string => {
  if (upper.length === 0 || lower.length === 0) return '';
  if (upper.length >= 2 && lower.length >= 2) {
    return buildBandAreaPath(upper, lower, { left: plotLeft, right: plotRight });
  }

  const extend = (points: PixelPoint[]): PixelPoint[] => [
    { x: plotLeft, y: points[0].y },
    ...points,
    { x: plotRight, y: points[points.length - 1].y },
  ];

  const topEdge = extend(upper);
  const bottomEdge = extend(lower).reverse();

  const toCommands = (points: PixelPoint[], startCommand: 'M' | 'L'): string =>
    points
      .map((point, index) => `${index === 0 ? startCommand : 'L'}${point.x},${point.y}`)
      .join(' ');

  return `${toCommands(topEdge, 'M')} ${toCommands(bottomEdge, 'L')} Z`;
};

/**
 * The plot area from recharts' clip rect. The chart draws no X axis line by default, so the bounds
 * and the baseline come from here.
 */
const getPlotClipRect = (
  surface: Element,
): { left: number; right: number; top: number; bottom: number } | null => {
  const rect = surface.querySelector('defs clipPath rect');
  const x = Number(rect?.getAttribute('x'));
  const y = Number(rect?.getAttribute('y'));
  const width = Number(rect?.getAttribute('width'));
  const height = Number(rect?.getAttribute('height'));
  if (![x, y, width, height].every(Number.isFinite)) return null;
  return { left: x, right: x + width, top: y, bottom: y + height };
};

/**
 * Horizontal extent of the plot area: from the X axis line when the axis draws one, else from the
 * clip rect.
 */
const getPlotBounds = (surface: Element): { left: number; right: number } | null => {
  const axisLine = surface.querySelector('.recharts-xAxis .recharts-cartesian-axis-line');
  if (axisLine) {
    const left = Number(axisLine.getAttribute('x1'));
    const right = Number(axisLine.getAttribute('x2'));
    return Number.isFinite(left) && Number.isFinite(right) ? { left, right } : null;
  }
  const clip = getPlotClipRect(surface);
  return clip ? { left: clip.left, right: clip.right } : null;
};

/**
 * Vertical extent of one category column, plus its left edge — used for the shaded column drawn
 * behind the hovered category. Derived from the bars themselves so it lines up with the group.
 */
const getCategoryColumn = (
  surface: Element,
  centres: number[],
  activeIndex: number,
  categoryCount: number,
): { x: number; width: number; y: number; height: number } | null => {
  if (activeIndex < 0 || centres.length === 0 || categoryCount <= 0) return null;
  const bounds = getPlotBounds(surface);
  const gridLines = Array.from(
    surface.querySelectorAll<SVGLineElement>('.recharts-cartesian-grid-horizontal line'),
  ).map((line) => Number(line.getAttribute('y1')));
  const axisLine = surface.querySelector('.recharts-xAxis .recharts-cartesian-axis-line');
  // The X axis line when the axis draws one, else the base of the plot.
  const baseline = axisLine
    ? Number(axisLine.getAttribute('y1'))
    : getPlotClipRect(surface)?.bottom ?? NaN;
  if (!bounds || !Number.isFinite(baseline)) return null;

  // Plot top: the top of recharts' clip rect. With the border, the gridline at the top of the plot
  // is not drawn, so the topmost gridline can sit one step lower. Without a clip rect: the topmost
  // gridline, else the start of a Y axis line an app turned on. Falling back to 0 would run the
  // column from the SVG origin rather than the plot top.
  const clipTop = getPlotClipRect(surface)?.top;
  const yAxisLine = surface.querySelector('.recharts-yAxis .recharts-cartesian-axis-line');
  const yAxisTop = Number(yAxisLine?.getAttribute('y1'));
  const getTop = (): number => {
    if (clipTop !== undefined && Number.isFinite(clipTop)) return clipTop;
    if (gridLines.length > 0) return Math.min(...gridLines);
    return Number.isFinite(yAxisTop) ? yAxisTop : 0;
  };
  const top = getTop();

  // Width comes from the number of data rows, not from `centres.length` — those agree only while
  // every row renders exactly one bar for this series, which is the assumption being removed here.
  //
  // The column shades the whole *category*, so it stays anchored to the category slot rather than
  // to the hovered bar's own centre: in a grouped chart those are deliberately different (that
  // difference is what the band re-anchoring exists to honour), and centring on the bar would slide
  // the shading off the period it is meant to mark.
  const width = (bounds.right - bounds.left) / categoryCount;
  return {
    x: bounds.left + activeIndex * width,
    width,
    y: top,
    height: baseline - top,
  };
};

/**
 * Reference-band rendering for `ChartBarWrapper` (web).
 *
 * Collects every band declared in the chart — the standalone `<ChartReferenceBand>` plus each
 * `<ChartBar>` that declares a min–max range — and, once Recharts has laid out the invisible bound
 * series, reads their pixel geometry and fills the region between each pair.
 *
 * The bounds' **y** comes from those bound series, so the range folds into the chart's y-domain and
 * a band wider than the bars is never clipped. The bounds' **x** is replaced with the owning
 * series' bar centres: a bound series sits at the *category* centre, which is right for a single
 * centred bar but would stack every band on the same x in a grouped chart.
 */
const useBarReferenceBand = ({
  children,
  data,
  containerRef,
  dataColorMapping,
  hoveredDataKey,
  hoveredBarIndex,
  selectedDataKeys,
  layout,
}: UseBarReferenceBandArgs): UseBarReferenceBandResult => {
  const { theme } = useTheme();
  const gradientNamespace = useGradientNamespace('bar-reference-band');

  const bandSources = useMemo<BandSource[]>(() => {
    const sources: BandSource[] = [];

    React.Children.forEach(children, (child) => {
      if (!isValidElement(child)) return;
      const id = getComponentId(child);

      // Standalone <ChartReferenceBand> — one band for the whole chart, always visible.
      if (id === commonComponentIds.chartReferenceBand) {
        const props = child.props as ChartReferenceBandProps;
        const colorToken =
          props.color ?? (REFERENCE_BAND_DEFAULT_COLOR as ReferenceBandLegendInfo['color']);
        sources.push({
          id: 'standalone',
          lowerClass: REFERENCE_BAND_LOWER_CLASS,
          upperClass: REFERENCE_BAND_UPPER_CLASS,
          lowerDataKey: props.lowerDataKey,
          upperDataKey: props.upperDataKey,
          name: props.name ?? REFERENCE_BAND_DEFAULT_NAME,
          colorToken,
          fillColor: getIn(theme.colors, colorToken),
          showLegend: props.showLegend ?? true,
          hoverOnly: false,
        });
        return;
      }

      // Per-bar band: a <ChartBar> declaring both range bounds. In the faintest step of the bar's
      // colour unless `rangeColor` says otherwise.
      if (id === componentIds.chartBar) {
        const props = child.props as ChartBarProps;
        // Only a string dataKey can name this series in the rendered DOM — recharts also allows a
        // number or a function, and those simply don't get a band.
        const dataKey = typeof props.dataKey === 'string' ? props.dataKey : null;
        if (!dataKey || !props.rangeLowerDataKey || !props.rangeUpperDataKey) return;
        const barColorToken = dataColorMapping[dataKey]?.colorToken;
        const colorToken =
          props.rangeColor ??
          (barColorToken
            ? getSeriesBandColorToken(barColorToken)
            : (REFERENCE_BAND_DEFAULT_COLOR as ReferenceBandLegendInfo['color']));
        sources.push({
          id: dataKey,
          lowerClass: perLineBandClass(dataKey, 'lower'),
          upperClass: perLineBandClass(dataKey, 'upper'),
          lowerDataKey: props.rangeLowerDataKey,
          upperDataKey: props.rangeUpperDataKey,
          name: props.rangeName ?? BAR_RANGE_DEFAULT_NAME,
          colorToken,
          fillColor: getIn(theme.colors, colorToken),
          // Per-bar bands are only on screen while their bar is hovered, so a permanent legend
          // swatch would advertise something that usually isn't visible. Opt in with
          // `showRangeLegend` if the chart needs it spelled out.
          showLegend: props.showRangeLegend ?? false,
          hoverOnly: true,
        });
      }
    });

    // `sanitizeBandKey` maps every character outside [A-Za-z0-9_-] to '-', so it is not injective:
    // dot-nested keys like `a.b` and `a b` both become `a-b`. The band layer looks its series up
    // with `querySelector`, which takes the first match, so two colliding series would silently
    // read each other's bars. Warn rather than guess which one was meant.
    if (__DEV__) {
      const seen = new Map<string, string>();
      sources.forEach((source) => {
        const existing = seen.get(source.lowerClass);
        if (existing !== undefined && existing !== source.id) {
          logger({
            message: `Reference bands for "${existing}" and "${source.id}" resolve to the same internal class name, so their bands would read each other's bars. Rename one of these dataKeys using only letters, digits, "_" or "-".`,
            moduleName: 'ChartBarWrapper',
            type: 'warn',
          });
        }
        seen.set(source.lowerClass, source.id);
      });
    }

    return sources;
  }, [children, theme, dataColorMapping]);

  /**
   * Bands are horizontal-layout only.
   *
   * Every piece of the geometry assumes it: bar centres come from each rect's `x`/`width`, the plot
   * extent is read off the x-axis line, the shaded column is vertical, and the band path is
   * flat-extended to the left and right plot edges. Under `layout="vertical"` all four produce
   * silently wrong positions, so the band is skipped rather than drawn in the wrong place.
   * Supporting vertical means mirroring each of them onto the other axis — a follow-up.
   */
  const hasReferenceBand = bandSources.length > 0 && layout !== 'vertical';

  const [bandGeoms, setBandGeoms] = useState<BandGeometry[]>([]);
  const [highlight, setHighlight] = useState<{
    x: number;
    width: number;
    y: number;
    height: number;
  } | null>(null);

  // Stable key of the sources' identity so the effect re-runs when bands are added/removed/recolored.
  //
  // The bound classNames are part of the signature, not just the id and colour: they are derived
  // from the range data keys, so swapping `rangeLowerDataKey` while the dataKey, colour and data
  // reference all stay put would otherwise leave the previous band on screen.
  const sourceSignature = useMemo(
    () =>
      bandSources
        .map(
          (source) =>
            `${source.id}:${source.fillColor}:${source.lowerClass}:${source.upperClass}:${source.hoverOnly}`,
        )
        .join('|'),
    [bandSources],
  );

  // Stable key of which series are visible. Toggling one off in the legend re-lays out the whole
  // bar group — every remaining bar shifts — so the anchored bands have to be rebuilt.
  const visibilitySignature = selectedDataKeys?.join('|');

  const computeBands = React.useCallback((): void => {
    const container = containerRef.current;
    if (!container || !hasReferenceBand) {
      setBandGeoms((prev) => (prev.length === 0 ? prev : []));
      setHighlight(null);
      return;
    }

    {
      const surface = container.querySelector('svg.recharts-surface');
      if (!surface) return;
      const bounds = getPlotBounds(surface);
      if (!bounds) return;

      const next: BandGeometry[] = [];
      let highlightCentres: number[] | null = null;

      bandSources.forEach((source) => {
        // Hover-reveal: a per-bar band is drawn only while its own bar is hovered.
        if (source.hoverOnly && source.id !== hoveredDataKey) return;

        const upperCurve = surface.querySelector<SVGPathElement>(
          `.${source.upperClass} .recharts-line-curve`,
        );
        const lowerCurve = surface.querySelector<SVGPathElement>(
          `.${source.lowerClass} .recharts-line-curve`,
        );
        if (!upperCurve || !lowerCurve) return;

        const upperAnchors = parsePathAnchors(upperCurve.getAttribute('d') ?? '');
        const lowerAnchors = parsePathAnchors(lowerCurve.getAttribute('d') ?? '');
        if (upperAnchors.length === 0 || lowerAnchors.length === 0) return;

        // Re-anchor each bound onto this series' own bar centres.
        //
        // The bound series render with `connectNulls`, so recharts filters undefined points out of
        // the path (`Curve.js`: `points.filter(defined)`) — a null in a range key means one fewer
        // anchor. Bars have no such filter; a null row still emits a zero-height rect. So anchor
        // position and bar position stop agreeing the moment the data has a gap.
        //
        // Mapping through the *data* index rather than array position is what makes that harmless:
        // anchor `k` belongs to row `definedIndices[k]`, whose bar centre is `centres[row]`. An
        // anchor with no matching bar simply keeps its own x instead of discarding the re-anchoring
        // for the whole series, which is what a length-equality guard would do.
        const centres = source.hoverOnly ? getBarCentres(surface, source.id) : null;

        const reanchor = (anchors: PixelPoint[], boundDataKey: string): PixelPoint[] => {
          if (!centres) return anchors;
          const { indices } = getDefinedNumericPoints(data, boundDataKey);
          if (indices.length !== anchors.length) {
            // Our model of what recharts put in the path is wrong. Warn loudly in dev — rather
            // than throw, since a data shape shouldn't take the chart down — and fall back to the
            // bound series' own x rather than anchoring to bars we can't line up.
            logger({
              message: `Reference band for "${source.id}" could not be anchored to its bars: the bound series "${boundDataKey}" rendered ${anchors.length} point(s) but ${indices.length} row(s) hold a numeric value. Falling back to category centres, which may not line up with the bars in a grouped chart.`,
              moduleName: 'ChartBarWrapper',
              type: 'warn',
            });
            return anchors;
          }
          return anchors.map((anchor, position) => {
            const centre = centres[indices[position]];
            return Number.isFinite(centre) ? { x: centre, y: anchor.y } : anchor;
          });
        };

        const upperPoints = reanchor(upperAnchors, source.upperDataKey);
        const lowerPoints = reanchor(lowerAnchors, source.lowerDataKey);
        const d = buildBarBandPath(upperPoints, lowerPoints, bounds.left, bounds.right);
        if (!d) return;

        const endFade = getExtendedBandEndFade(
          Math.min(upperPoints[0].x, lowerPoints[0].x),
          Math.max(upperPoints[upperPoints.length - 1].x, lowerPoints[lowerPoints.length - 1].x),
          bounds.left,
          bounds.right,
        );
        if (source.hoverOnly && centres) highlightCentres = centres;
        next.push({
          id: source.id,
          d,
          fillColor: source.fillColor,
          endFade,
        });
      });

      setBandGeoms((prev) => (geomsEqual(prev, next) ? prev : next));

      // Shaded column behind the hovered category — only meaningful alongside a hovered band.
      const nextHighlight =
        highlightCentres !== null && hoveredBarIndex !== null
          ? getCategoryColumn(surface, highlightCentres, hoveredBarIndex, data.length)
          : null;
      setHighlight((prev) => {
        const isSame =
          (prev === null && nextHighlight === null) ||
          (prev !== null &&
            nextHighlight !== null &&
            prev.x === nextHighlight.x &&
            prev.width === nextHighlight.width &&
            prev.y === nextHighlight.y &&
            prev.height === nextHighlight.height);
        return isSame ? prev : nextHighlight;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, hasReferenceBand, bandSources, hoveredDataKey, hoveredBarIndex, data]);

  // Latest computeBands, so the observers below can call it without being torn down and rebuilt
  // every time the hovered bar changes.
  const computeBandsRef = React.useRef(computeBands);
  useLayoutEffect(() => {
    computeBandsRef.current = computeBands;
  });

  // Recompute whenever an input to the geometry changes.
  useLayoutEffect(() => {
    computeBands();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    data,
    hasReferenceBand,
    sourceSignature,
    hoveredDataKey,
    hoveredBarIndex,
    visibilitySignature,
  ]);

  // Observer lifecycle, kept separate from the recompute above and keyed only on what changes the
  // observation target. Hover state deliberately isn't a dependency here: it changes on every bar
  // the pointer crosses, and rebuilding both observers that often is pure waste.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || !hasReferenceBand) return undefined;

    const cleanups: Array<() => void> = [];
    if (typeof MutationObserver !== 'undefined') {
      // Debounced with requestAnimationFrame, matching LineChart's band hook — Recharts finishes
      // laying the bars out a commit or two after a legend toggle, and this is what settles the
      // band on its final anchors.
      //
      // The debounce is also what keeps the bar entry animation cheap. Bars animate `x`/`width`, so
      // records arrive every frame, but each one cancels the pending frame — the expensive sweep
      // runs once, after the last one, not once per frame. That is why `x`/`width` can be watched
      // here where LineChart only needs `d`: bar centres are read from the rects themselves.
      let rafId: number | null = null;
      const mutationObserver = new MutationObserver((mutations) => {
        // Ignore mutations from our own band layer to avoid a re-entrant loop.
        const isBandMutation = mutations.some(
          (mutation) =>
            mutation.target instanceof Element &&
            mutation.target.closest(`.${REFERENCE_BAND_LAYER_CLASS}`),
        );
        if (isBandMutation) return;
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          rafId = null;
          computeBandsRef.current();
        });
      });
      mutationObserver.observe(container, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['d', 'x', 'width'],
      });
      cleanups.push(() => {
        mutationObserver.disconnect();
        if (rafId !== null) cancelAnimationFrame(rafId);
      });
    }
    if (typeof ResizeObserver !== 'undefined') {
      const resizeObserver = new ResizeObserver(() => computeBandsRef.current());
      resizeObserver.observe(container);
      cleanups.push(() => resizeObserver.disconnect());
    }
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [containerRef, hasReferenceBand]);

  const renderReferenceBands = (): React.ReactElement | null => {
    if (!hasReferenceBand || bandGeoms.length === 0) return null;
    return (
      <g className={REFERENCE_BAND_LAYER_CLASS}>
        {highlight ? (
          <rect
            x={highlight.x}
            y={highlight.y}
            width={highlight.width}
            height={highlight.height}
            fill={theme.colors.surface.background.gray.moderate}
            opacity={BAND_HIGHLIGHT_OPACITY}
          />
        ) : null}
        {bandGeoms.map((band, index) => {
          const fillId = `${gradientNamespace}-band-${index}`;
          const fadeId = `${gradientNamespace}-band-ends-${index}`;
          const { endFade } = band;
          return (
            <React.Fragment key={`reference-band-${band.id}`}>
              <defs>
                <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0"
                    stopColor={band.fillColor}
                    stopOpacity={REFERENCE_BAND_TOP_OPACITY}
                  />
                  <stop
                    offset="1"
                    stopColor={band.fillColor}
                    stopOpacity={REFERENCE_BAND_BOTTOM_OPACITY}
                  />
                </linearGradient>
                {endFade ? <ReferenceBandEndFade id={fadeId} fade={endFade} /> : null}
              </defs>
              <path
                d={band.d}
                fill={`url(#${fillId})`}
                mask={endFade ? `url(#${fadeId})` : undefined}
                stroke="none"
              />
            </React.Fragment>
          );
        })}
      </g>
    );
  };

  const referenceBandLegendInfos = useMemo<ReferenceBandLegendInfo[]>(
    () =>
      bandSources
        .filter((source) => source.showLegend)
        .map((source) => ({
          name: source.name,
          color: source.colorToken,
          fillOpacity: REFERENCE_BAND_FILL_OPACITY,
        })),
    [bandSources],
  );

  return { hasReferenceBand, renderReferenceBands, referenceBandLegendInfos };
};

export { useBarReferenceBand, buildBarBandPath, getBarCentres, getCategoryColumn };
export type { UseBarReferenceBandArgs, UseBarReferenceBandResult, BandSource, BandGeometry };
