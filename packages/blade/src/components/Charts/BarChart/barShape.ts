/**
 * Bar geometry shared by the web and native bar charts, so both draw the same bar: rounded at its
 * value end only, a gradient from the value end to the base, and a gap between stacked segments.
 */
import { readDataKey } from '../utils/chartValueFormat';
import { BAR_BASE_OPACITY, HORIZONTAL_BAR_BASE_OPACITY } from './tokens';

/** The end of a bar that shows its value: the top of a column, the right of a horizontal bar. */
type BarValueEnd = 'top' | 'bottom' | 'left' | 'right';

/**
 * The value end of a bar. A column (`layout="horizontal"`) grows up, a horizontal bar
 * (`layout="vertical"`) grows right; a negative value grows the other way.
 */
const getBarValueEnd = ({
  isHorizontalBar,
  isNegative,
}: {
  isHorizontalBar: boolean;
  isNegative: boolean;
}): BarValueEnd => {
  if (isHorizontalBar) return isNegative ? 'left' : 'right';
  return isNegative ? 'bottom' : 'top';
};

/**
 * An SVG path for a bar with its two value-end corners rounded and its base square. The radius is
 * capped so the corners never overlap on a thin or short bar. A width or height below zero, as
 * recharts gives for a negative value, is turned around first. `baseGap` comes off the base side,
 * so a stacked segment opens a gap towards the segment under it.
 */
const getBarPath = ({
  x: rawX,
  y: rawY,
  width: rawWidth,
  height: rawHeight,
  radius,
  valueEnd,
  baseGap = 0,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  valueEnd: BarValueEnd;
  baseGap?: number;
}): string => {
  let x = rawWidth < 0 ? rawX + rawWidth : rawX;
  let y = rawHeight < 0 ? rawY + rawHeight : rawY;
  let w = Math.abs(rawWidth);
  let h = Math.abs(rawHeight);
  if (valueEnd === 'top' || valueEnd === 'bottom') {
    h = Math.max(0, h - baseGap);
    if (valueEnd === 'bottom') y += baseGap;
  } else {
    w = Math.max(0, w - baseGap);
    if (valueEnd === 'right') x += baseGap;
  }
  if (w === 0 || h === 0) return '';
  const isColumn = valueEnd === 'top' || valueEnd === 'bottom';
  // Both corners sit on the value end: across the bar each gets half its thickness, along it the
  // whole length.
  const r = Math.max(0, Math.min(radius, isColumn ? w / 2 : h / 2, isColumn ? h : w));

  switch (valueEnd) {
    case 'top':
      return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${
        x + w
      },${y + r} V${y + h} Z`;
    case 'bottom':
      return `M${x},${y} V${y + h - r} Q${x},${y + h} ${x + r},${y + h} H${x + w - r} Q${x + w},${
        y + h
      } ${x + w},${y + h - r} V${y} Z`;
    case 'right':
      return `M${x},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${
        y + h
      } ${x + w - r},${y + h} H${x} Z`;
    case 'left':
    default:
      return `M${x + w},${y} H${x + r} Q${x},${y} ${x},${y + r} V${y + h - r} Q${x},${y + h} ${
        x + r
      },${y + h} H${x + w} Z`;
  }
};

/**
 * A bar's gradient, in the bar's own box (0 to 1): solid at the value end, `baseOpacity` at the
 * base. The box is the bar's own, so one gradient per series and value end serves every bar.
 */
const getBarGradient = (
  valueEnd: BarValueEnd,
): { x1: number; y1: number; x2: number; y2: number; baseOpacity: number } => {
  switch (valueEnd) {
    case 'top':
      return { x1: 0, y1: 0, x2: 0, y2: 1, baseOpacity: BAR_BASE_OPACITY };
    case 'bottom':
      return { x1: 0, y1: 1, x2: 0, y2: 0, baseOpacity: BAR_BASE_OPACITY };
    case 'right':
      return { x1: 1, y1: 0, x2: 0, y2: 0, baseOpacity: HORIZONTAL_BAR_BASE_OPACITY };
    case 'left':
    default:
      return { x1: 0, y1: 0, x2: 1, y2: 0, baseOpacity: HORIZONTAL_BAR_BASE_OPACITY };
  }
};

/**
 * Where a segment sits in its stack for one row of data: `isBase` when no visible segment with a
 * value sits under it, `isOuter` when none sits on top. Only the outer segment is rounded, and every
 * segment but the base leaves a gap under it. `stackDataKeys` lists the stack's visible series from
 * the base out. A segment that is the only one with a value is both.
 */
const getStackPosition = ({
  dataKey,
  stackDataKeys,
  row,
}: {
  dataKey: string;
  stackDataKeys: string[];
  row: Record<string, unknown> | undefined;
}): { isBase: boolean; isOuter: boolean } => {
  const withValue = stackDataKeys.filter((key) => {
    const value = Number(readDataKey(row, key));
    return Number.isFinite(value) && value !== 0;
  });
  if (withValue.length === 0) return { isBase: true, isOuter: true };
  return {
    isBase: withValue[0] === dataKey,
    isOuter: withValue[withValue.length - 1] === dataKey,
  };
};

export { getBarValueEnd, getBarPath, getBarGradient, getStackPosition };
export type { BarValueEnd };
