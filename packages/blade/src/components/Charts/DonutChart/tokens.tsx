import { border, spacing } from '~tokens/global';

// Base pixel values - these will be scaled based on container size. The ring is a third of the
// outer radius at every size: the hole is two thirds.
const RADIUS_MAPPING = {
  small: { outerRadius: 80, innerRadius: 53 },
  medium: { outerRadius: 120, innerRadius: 80 },
  large: { outerRadius: 162, innerRadius: 108 },
};

// The gap between two slices, even from the hole to the edge (spacing.2, 4px), and the radius of
// every slice corner (border.radius.xsmall, 4px), as on bars.
const DONUT_SLICE_GAP = spacing[2];
const DONUT_CORNER_RADIUS = border.radius.xsmall;

// The minimum container dimension for which the base pixel values are designed
const BASE_CONTAINER_SIZE = {
  small: 180, // 80 * 2 + some padding
  medium: 260, // 120 * 2 + some padding
  large: 340, // 162 * 2 + some padding
};

// Room kept between the ring and the edge of its box, in px, so the ring's anti-aliased edge is
// never cut. A hovered slice does not grow.
const DONUT_EDGE = 1;

const START_AND_END_ANGLES = {
  circle: { startAngle: 450, endAngle: 90 },
  semicircle: { startAngle: 180, endAngle: 0 },
};

const componentId = {
  chartDonut: 'chartDonut',
  cell: 'cell',
};

// The centre text: the figure (size.400, 20px, semibold) above its label (size.50, 11px).
const CENTER_VALUE_FONT_SIZE = 400;
const CENTER_LABEL_FONT_SIZE = 50;
// Each line's offset from the ring's centre, in px, on web. The pair is centred on the hole; in a
// semicircle, whose centre is on its baseline, both sit inside the arc.
const CENTER_TEXT_DY = {
  circle: { value: { withLabel: -8, alone: 0 }, label: { withValue: 13, alone: 0 } },
  semicircle: { value: { withLabel: -24, alone: -12 }, label: { withValue: -4, alone: -8 } },
} as const;
// Native lays the text out as one block centred on the ring's centre; in a semicircle the block
// moves up by this much, to sit inside the arc.
const NATIVE_SEMICIRCLE_TEXT_LIFT = -20;

export {
  RADIUS_MAPPING,
  DONUT_EDGE,
  BASE_CONTAINER_SIZE,
  componentId,
  START_AND_END_ANGLES,
  CENTER_VALUE_FONT_SIZE,
  CENTER_LABEL_FONT_SIZE,
  CENTER_TEXT_DY,
  NATIVE_SEMICIRCLE_TEXT_LIFT,
  DONUT_SLICE_GAP,
  DONUT_CORNER_RADIUS,
};
