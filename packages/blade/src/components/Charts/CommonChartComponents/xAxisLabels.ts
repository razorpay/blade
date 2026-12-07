import { truncateToFit } from './utils';

type XLabelAnchor = 'start' | 'middle' | 'end';

/**
 * How an X label aligns to its tick. A line or area chart starts its first label at its tick and
 * ends its last label at its tick (`isEdgeAnchored`). Each other label is centred on its tick. A
 * centred label that reaches past the left edge of the chart starts at its tick instead, and one
 * that reaches past the right edge ends at its tick. So no label reaches past an edge.
 */
const getXLabelAnchor = ({
  x,
  width,
  isFirst,
  isLast,
  isEdgeAnchored,
  chartLeft = -Infinity,
  chartRight = Infinity,
}: {
  /** The tick, in px. */
  x: number;
  /** The width of the label, in px. */
  width: number;
  isFirst: boolean;
  isLast: boolean;
  isEdgeAnchored: boolean;
  /** The left edge of the chart, in px. */
  chartLeft?: number;
  /** The right edge of the chart, in px. */
  chartRight?: number;
}): XLabelAnchor => {
  if (isEdgeAnchored && isFirst) return 'start';
  if (isEdgeAnchored && isLast) return 'end';
  if (x - width / 2 < chartLeft) return 'start';
  if (x + width / 2 > chartRight) return 'end';
  return 'middle';
};

type XLabelAnchorInput = Parameters<typeof getXLabelAnchor>[0];

/**
 * How far a label reaches to the left and the right of its tick. Each line aligns as
 * `getXLabelAnchor` sets.
 */
const getXLabelReach = ({
  widths,
  ...anchorInput
}: Omit<XLabelAnchorInput, 'width'> & {
  /** The width of each line, in px. */
  widths: number[];
}): { left: number; right: number } =>
  widths.reduce(
    (reach, width) => {
      const anchor = getXLabelAnchor({ ...anchorInput, width });
      const left = anchor === 'start' ? 0 : anchor === 'end' ? width : width / 2;
      return { left: Math.max(reach.left, left), right: Math.max(reach.right, width - left) };
    },
    { left: 0, right: 0 },
  );

/**
 * Which X labels a chart shows, so that no two labels overlap. The first and the last label stay
 * where they can. Each label is one line.
 *
 * A label of width 0 is blank: the app's `tickFormatter` hides it. It never shows, and the labels
 * the app shows thin among themselves. So the app's own rule decides which labels can show.
 *
 * The labels sit at equal steps across the plot. Each label aligns to its tick as
 * `getXLabelAnchor` sets, so the thinning uses the same reach as the drawn label.
 */
const getVisibleXLabelIndexes = ({
  widths,
  plotWidth,
  minGap,
  isBand,
  isEdgeAnchored,
  paddingLeft = 0,
  paddingRight = 0,
  chartLeft,
  chartRight,
}: {
  /** The width of each label, in px, in data order. 0 for a blank label. */
  widths: number[];
  /** The width of the plot, in px. */
  plotWidth: number;
  /** The smallest gap between two labels, in px. */
  minGap: number;
  /** True for a bar chart: each tick sits in the middle of a band. */
  isBand: boolean;
  /** True for a line or area chart: the first and last labels align to their tick. */
  isEdgeAnchored: boolean;
  paddingLeft?: number;
  paddingRight?: number;
  /** The left edge of the chart, in px from the left of the plot. */
  chartLeft?: number;
  /** The right edge of the chart, in px from the left of the plot. */
  chartRight?: number;
}): number[] => {
  const count = widths.length;
  const shown = widths.flatMap((width, index) => (width > 0 ? [index] : []));
  if (shown.length <= 1) return shown;
  const span = Math.max(0, plotWidth - paddingLeft - paddingRight);
  const step = isBand ? span / count : span / (count - 1);

  // How far a label reaches to the left or the right of its tick.
  const reach = (index: number, side: 'left' | 'right'): number =>
    getXLabelReach({
      x: paddingLeft + step * (isBand ? index + 0.5 : index),
      widths: [widths[index]],
      isFirst: index === 0,
      isLast: index === count - 1,
      isEdgeAnchored,
      chartLeft,
      chartRight,
    })[side];
  const fits = (left: number, right: number): boolean =>
    (right - left) * step - reach(left, 'right') - reach(right, 'left') >= minGap;

  const last = shown[shown.length - 1];
  for (let every = 1; every < shown.length; every += 1) {
    const indexes: number[] = [];
    for (let i = 0; i < shown.length - 1; i += every) indexes.push(shown[i]);
    // Keep the last label. When it meets the label before it, that label goes instead.
    if (fits(indexes[indexes.length - 1], last)) {
      indexes.push(last);
    } else if (indexes.length > 1 && fits(indexes[indexes.length - 2], last)) {
      indexes.pop();
      indexes.push(last);
    }
    if (indexes.every((index, i) => i === 0 || fits(indexes[i - 1], index))) return indexes;
  }
  return [shown[0]];
};

/** One X label of a bar chart, on one or two lines. */
type WrappedXLabel = {
  lines: string[];
  /** True when a line ends with an ellipsis. The full text then shows in a title. */
  isCut: boolean;
};

/** A label can break after one of these marks. */
const isBreakMark = (char: string): boolean => char === '-' || char === '_' || char === '/';

/** A narrower band does not wrap: about 4 characters and an ellipsis. */
const MIN_WRAP_SAMPLE = 'abcd…';

/**
 * The ways to put a label on two lines: at a space (the space goes), or after `-`, `_` or `/`
 * (the mark stays on the first line). A no-break space is a space too, as recharts reads it. The
 * first line grows from the shortest to the longest.
 */
const getXLabelBreaks = (text: string, kind: 'space' | 'mark'): string[][] =>
  // UTF-16 units, as `slice` and `length` count: an emoji is 2 units and is never a break.
  text.split('').flatMap((char, index) => {
    const isBreak = kind === 'space' ? /\s/.test(char) : isBreakMark(char);
    if (index === 0 || index >= text.length - 1 || !isBreak) return [];
    const first = text.slice(0, kind === 'mark' ? index + 1 : index).trimEnd();
    const rest = text.slice(index + 1).trimStart();
    return first && rest ? [[first, rest]] : [];
  });

/**
 * The break whose wider line is the narrowest. Of two that are as narrow, the later one, so the
 * first line is the longer.
 */
const getNarrowestBreak = (
  breaks: string[][],
  measure: (part: string) => number,
): string[] | undefined => {
  const widest = (lines: string[]): number => Math.max(...lines.map(measure));
  return breaks.reduce<string[] | undefined>(
    (best, lines) => (best === undefined || widest(lines) <= widest(best) ? lines : best),
    undefined,
  );
};

/**
 * Puts a label on at most two lines, each at most `maxWidth` wide. A label with a break point
 * breaks only there, never inside a word:
 * 1. The narrowest break where both lines fit: at a space, else after `-`, `_` or `/`.
 * 2. Else the narrowest break where the first line fits, in the same order.
 * 3. Else the narrowest break.
 * A line that is still too wide ends with an ellipsis. Only a label with no break point breaks
 * between two characters, and its second line never starts with a mark.
 */
const wrapXLabel = ({
  text,
  maxWidth,
  measure,
}: {
  text: string;
  maxWidth: number;
  /** The width of a text in px. */
  measure: (part: string) => number;
}): WrappedXLabel => {
  if (measure(text) <= maxWidth) return { lines: [text], isCut: false };
  const spaceBreaks = getXLabelBreaks(text, 'space');
  const markBreaks = getXLabelBreaks(text, 'mark');
  const fits = (line: string): boolean => measure(line) <= maxWidth;
  const narrowestWhere = (isFit: (lines: string[]) => boolean): string[] | undefined =>
    getNarrowestBreak(spaceBreaks.filter(isFit), measure) ??
    getNarrowestBreak(markBreaks.filter(isFit), measure);
  const atBreak =
    narrowestWhere((lines) => lines.every(fits)) ??
    narrowestWhere(([first]) => fits(first)) ??
    narrowestWhere(() => true);
  const byCharacter = (): string[] => {
    let end = 1;
    while (end < text.length - 1 && measure(text.slice(0, end + 1)) <= maxWidth) end += 1;
    // The second line never starts with a mark: the mark stays with the word before it.
    while (end > 1 && isBreakMark(text[end])) end -= 1;
    return [text.slice(0, end), text.slice(end)];
  };
  const lines = (atBreak ?? byCharacter()).filter(Boolean);
  const fitted = lines.map((line) => truncateToFit(line, maxWidth, measure));
  return { lines: fitted, isCut: fitted.some((line, index) => line !== lines[index]) };
};

/**
 * The X labels of a bar chart with its categories on the X axis. Each label sits in its band.
 * In this order:
 * 1. Every label fits on one line, with `minGap` between two labels: each shows on one line.
 * 2. Else, when a band can hold about 4 characters and an ellipsis: each label shows, on up to
 *    two lines, as `wrapXLabel` sets. `wrappedLabels` holds the lines.
 * 3. Else: the labels thin on one line, as `getVisibleXLabelIndexes` sets.
 *
 * A label that `texts` leaves blank never shows.
 */
const getBarXLabelLayout = ({
  texts,
  measure,
  plotWidth,
  minGap,
  paddingLeft = 0,
  paddingRight = 0,
  chartLeft,
  chartRight,
}: {
  /** The text of each label, as `tickFormatter` writes it, in data order. */
  texts: string[];
  /** The width of a text in px. */
  measure: (part: string) => number;
  plotWidth: number;
  minGap: number;
  paddingLeft?: number;
  paddingRight?: number;
  chartLeft?: number;
  chartRight?: number;
}): { visibleLabelIndexes: number[]; wrappedLabels?: WrappedXLabel[] } => {
  const widths = texts.map((text) => (text.trim() ? measure(text) : 0));
  const visibleLabelIndexes = getVisibleXLabelIndexes({
    widths,
    plotWidth,
    minGap,
    isBand: true,
    isEdgeAnchored: false,
    paddingLeft,
    paddingRight,
    chartLeft,
    chartRight,
  });
  const shownCount = widths.filter((width) => width > 0).length;
  const band = Math.max(0, plotWidth - paddingLeft - paddingRight) / texts.length;
  const maxWidth = band - minGap;
  if (visibleLabelIndexes.length === shownCount || maxWidth < measure(MIN_WRAP_SAMPLE)) {
    return { visibleLabelIndexes };
  }
  return {
    visibleLabelIndexes: widths.flatMap((width, index) => (width > 0 ? [index] : [])),
    wrappedLabels: texts.map((text) => wrapXLabel({ text, maxWidth, measure })),
  };
};

/**
 * The narrowest two-line form of a label, with no ellipsis: the break at a space, else after a
 * mark, that gives the narrowest wider line. A label with no such break stays on one line.
 */
const wrapXLabelNarrow = ({
  text,
  measure,
}: {
  text: string;
  measure: (part: string) => number;
}): WrappedXLabel => {
  const narrowest =
    getNarrowestBreak(getXLabelBreaks(text, 'space'), measure) ??
    getNarrowestBreak(getXLabelBreaks(text, 'mark'), measure);
  return { lines: narrowest ?? [text], isCut: false };
};

/**
 * The X labels of a category axis when the app sets `interval`: the chart does not thin. The app
 * shows every (`interval` + 1)th label, from the first, and leaves a label blank with its
 * `tickFormatter`.
 *
 * When two shown labels next to each other overlap, or keep less than `minGap` between them, each
 * shown label wraps to its narrowest two-line form, as `wrapXLabelNarrow` sets. When two labels
 * still meet, each of them gets half the space to each shown neighbour, or the space to the edge
 * of the chart, and wraps to it, as `wrapXLabel` sets, with an ellipsis when it must. The space
 * is between shown labels, so a blank label gives its room to its neighbours.
 *
 * `undefined` when every shown label fits on one line.
 */
const getAppIntervalXLabelLayout = ({
  texts,
  interval,
  measure,
  plotWidth,
  minGap,
  isBand,
  isEdgeAnchored,
  paddingLeft = 0,
  paddingRight = 0,
  chartLeft = -Infinity,
  chartRight = Infinity,
}: {
  /** The text of each label, as `tickFormatter` writes it, in data order. */
  texts: string[];
  interval: number;
  measure: (part: string) => number;
  plotWidth: number;
  minGap: number;
  isBand: boolean;
  isEdgeAnchored: boolean;
  paddingLeft?: number;
  paddingRight?: number;
  chartLeft?: number;
  chartRight?: number;
}): WrappedXLabel[] | undefined => {
  const count = texts.length;
  const shown = texts.flatMap((text, index) =>
    index % (Math.max(0, Math.floor(interval)) + 1) === 0 && text.trim() ? [index] : [],
  );
  if (shown.length <= 1) return undefined;
  const span = Math.max(0, plotWidth - paddingLeft - paddingRight);
  const step = isBand ? span / count : span / Math.max(1, count - 1);
  const tickX = (index: number): number => paddingLeft + step * (isBand ? index + 0.5 : index);

  const oneLine = (text: string): WrappedXLabel => ({ lines: [text], isCut: false });
  const labels = shown.map((index) => oneLine(texts[index]));
  const reach = (k: number): { left: number; right: number } =>
    getXLabelReach({
      x: tickX(shown[k]),
      widths: labels[k].lines.map(measure),
      isFirst: shown[k] === 0,
      isLast: shown[k] === count - 1,
      isEdgeAnchored,
      chartLeft,
      chartRight,
    });
  const meets = (k: number): boolean =>
    tickX(shown[k]) - tickX(shown[k - 1]) - reach(k - 1).right - reach(k).left < minGap;
  const anyMeet = (): boolean => shown.some((_, k) => k > 0 && meets(k));
  if (!anyMeet()) return undefined;

  shown.forEach((index, k) => {
    labels[k] = wrapXLabelNarrow({ text: texts[index], measure });
  });

  // Half the space to each shown neighbour. At the end of the row, the space to the chart edge.
  const roomOf = (k: number): number => {
    const index = shown[k];
    const x = tickX(index);
    const half = (from: number, to: number): number => (tickX(to) - tickX(from) - minGap) / 2;
    const left = k > 0 ? half(shown[k - 1], index) : x - chartLeft;
    const right = k < shown.length - 1 ? half(index, shown[k + 1]) : chartRight - x;
    if (isEdgeAnchored && index === 0) return right;
    if (isEdgeAnchored && index === count - 1) return left;
    // At the end of the row, a label too wide to centre starts or ends at its tick.
    if (k === 0 && 2 * left < right) return right;
    if (k === shown.length - 1 && 2 * right < left) return left;
    return 2 * Math.min(left, right);
  };
  const isTight = shown.map(() => false);
  // Gives a label half the space to each neighbour. False when it has that already.
  const tighten = (k: number): boolean => {
    if (isTight[k]) return false;
    isTight[k] = true;
    const room = roomOf(k);
    if (labels[k].lines.some((line) => measure(line) > room)) {
      labels[k] = wrapXLabel({ text: texts[shown[k]], maxWidth: room, measure });
    }
    return true;
  };
  let hasChanged = true;
  while (hasChanged) {
    hasChanged = false;
    for (let k = 1; k < shown.length; k += 1) {
      if (meets(k)) {
        const isLeftTightened = tighten(k - 1);
        const isRightTightened = tighten(k);
        hasChanged = hasChanged || isLeftTightened || isRightTightened;
      }
    }
  }
  return texts.map((text, index) => {
    const k = shown.indexOf(index);
    return k === -1 ? oneLine(text) : labels[k];
  });
};

export {
  getVisibleXLabelIndexes,
  getXLabelAnchor,
  getBarXLabelLayout,
  getAppIntervalXLabelLayout,
  wrapXLabel,
};
export type { WrappedXLabel };
