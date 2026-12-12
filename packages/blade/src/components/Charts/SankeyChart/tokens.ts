import { CHART_FADE_OPACITY } from '../CommonChartComponents/tokens';
import { border, opacity, size } from '~tokens/global';

/**
 * SankeyChart layout and interaction tokens.
 *
 * Colors, typography, spacing, and motion all come from the Blade theme
 * via `useTheme()` at render time. Only stateless, non-theme constants live here.
 */

// ── Layout ────────────────────────────────────────────────────────────────────
/** Width of each node bar in px (size.10) */
export const NODE_WIDTH = size[10];
/**
 * Corner radius of each node bar (border.radius.2xsmall, 2px). A node is only 10px wide, so the 4px
 * corner other marks use turns its ends into half-circles; 2px keeps it a rounded rectangle.
 */
export const NODE_CORNER_RADIUS = border.radius['2xsmall'];

// ── Label chip geometry ───────────────────────────────────────────────────────
/** Minimum width for a label chip in px */
export const CHIP_MIN_WIDTH = 80;
/**
 * Maximum width for a label chip in px on **native**, where content wider than
 * (CHIP_MAX_WIDTH - horizontal padding) wraps to two lines.
 * The web chart renders single-line labels and caps them at `LABEL_MAX_WIDTH` instead.
 */
export const CHIP_MAX_WIDTH = 160;
/**
 * Maximum width for a single-line label on **web** (chip or plain text), in px.
 * Matches the 200px cap that axis label chips use across Blade charts
 * (`MAX_WIDTH` in CommonChartComponents tokens). Content wider than this is truncated
 * with an ellipsis — the name first, the value text only as a last resort.
 */
export const LABEL_MAX_WIDTH = 200;

/**
 * Free space kept between a label and the next column when the chart is narrow enough for the
 * column gap, not `LABEL_MAX_WIDTH`, to set the label budget (web).
 */
export const LABEL_COLUMN_CLEARANCE = 8;
/**
 * Fixed pixel budget reserved for the humanized value + percentage part of a label chip,
 * e.g. "1.24L txn  (100%)". Used by the **native** chart when computing the dynamic
 * right margin before node values are available. The web chart measures the exact
 * label text of every node instead.
 */
export const CHIP_VALUE_BUDGET = 120;
/**
 * Diameter of the colour indicator dot rendered inside labels when `showColorIndicator`
 * is set, in px. Gap to the text uses `theme.spacing[2]`.
 */
export const COLOR_INDICATOR_SIZE = 8;

// ── Grouping (web) ─────────────────────────────────────────────────────────────
/** Prefix of the synthetic node id that stands in for a column's grouped nodes */
export const SANKEY_GROUP_ID_PREFIX = '__blade_sankey_group__';
/** Colour token of a group node — neutral, so it never competes with real categories */
export const GROUP_NODE_COLOR_TOKEN = 'data.background.categorical.gray.intense';
/**
 * Maximum width of a group node's single-line label, in px. A group label carries the member
 * count and a trailing chevron on top of the value text, so it gets more room than
 * `LABEL_MAX_WIDTH` before its name is truncated.
 */
export const GROUP_LABEL_MAX_WIDTH = 240;
/** Size of the chevron drawn at the end of a group's label, in px (Blade icon `small`) */
export const GROUP_CHEVRON_SIZE = 12;
/** Members listed in a group's tooltip before it collapses the rest into "and n more" */
export const TOOLTIP_MAX_MEMBERS = 6;
/** Distance between the hovered shape and the tooltip, in px */
export const TOOLTIP_OFFSET = 12;
/** Minimum rendered height for a node bar in px — prevents invisible zero-height nodes */
export const NODE_MIN_HEIGHT = 1;

// ── Vertical orientation (native-only) ────────────────────────────────────────
/**
 * Fallback height (px) reserved below each node bar for its label chip when the
 * native SankeyChart renders in `orientation="vertical"`. Enough for a two-line
 * wrapped chip so the bottom stage's label never clips off-canvas.
 * (Theme spacing is added on top of this at render time.)
 */
export const VERTICAL_LABEL_RESERVE = 44;

// ── Link opacity states ────────────────────────────────────────────────────────
// A flow's own opacity is in its gradient (`SANKEY_FLOW_OPACITY`), so a link at rest or hovered
// draws at full opacity, and everything but the hovered item fades to the one level every chart
// shares.
export const LINK_ACTIVE_OPACITY = 1;
export const LINK_DIMMED_OPACITY = CHART_FADE_OPACITY;

/**
 * Each flow runs from its source node's colour to its target node's colour, along the flow: 48% to
 * 24% (opacity.600 to opacity.400). In dark mode 64% to 32% (opacity.800 to opacity.500), as 48%
 * to 24% looks muddy on a dark card.
 */
const SANKEY_FLOW_OPACITY = {
  light: { source: opacity[600], target: opacity[400] },
  dark: { source: opacity[800], target: opacity[500] },
} as const;
export const getSankeyFlowOpacity = (
  colorScheme: 'light' | 'dark',
): typeof SANKEY_FLOW_OPACITY[keyof typeof SANKEY_FLOW_OPACITY] => SANKEY_FLOW_OPACITY[colorScheme];

// ── Node opacity states ───────────────────────────────────────────────────────
export const NODE_DEFAULT_OPACITY = 1;
export const NODE_DIMMED_OPACITY = CHART_FADE_OPACITY;

// ── Tooltip ───────────────────────────────────────────────────────────────────
/** Must sit above the SVG stacking context */
export const TOOLTIP_Z_INDEX = 100;

// ── Responsive layout ─────────────────────────────────────────────────────────
// ── Label vertical alignment ──────────────────────────────────────────────────
/**
 * Cap-height ratio for the Inter font family.
 * Uppercase glyphs occupy ~72% of font-size above the baseline.
 * Used for vertical SVG text alignment in node label rendering.
 * Update if Blade's base font family ever changes.
 */
export const LABEL_CAP_HEIGHT_RATIO = 0.72;

// ── Component IDs ─────────────────────────────────────────────────────────────
// PascalCase values match the convention used by BarChart ('ChartBar'),
// AreaChart ('ChartArea'), and LineChart ('ChartLine').
export const componentIds = {
  ChartSankey: 'ChartSankey',
  ChartSankeyWrapper: 'ChartSankeyWrapper',
  ChartSankeyTooltip: 'ChartSankeyTooltip',
};
