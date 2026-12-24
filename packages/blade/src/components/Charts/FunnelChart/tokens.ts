import { border, opacity, spacing } from '~tokens/global';

const componentIds = {
  chartFunnel: 'ChartFunnel',
};

const NAME_KEY = 'name';
const VALUE_KEY = 'value';

// The gap between two stages (spacing.2, 4px), as between bars and donut slices.
const FUNNEL_STAGE_GAP = spacing[2];
// The corner radius at the funnel's two ends (border.radius.xsmall, 4px), as on every chart mark.
const FUNNEL_CORNER_RADIUS = border.radius.xsmall;
// The thinnest a stage gets, so a stage with a tiny count still shows (spacing.2, 4px).
const FUNNEL_MIN_THICKNESS = spacing[2];
// The space between the band and a label beside it (spacing.4, 12px).
const FUNNEL_LABEL_GAP = spacing[4];
// Chips: the count above (or beside) each stage, and its share inside the band.
const FUNNEL_CHIP_HEIGHT = 22;
const FUNNEL_CHIP_PADDING_X = spacing[3];
// At most this share of the width goes to the stage names of a vertical funnel.
const FUNNEL_NAME_MAX_SHARE = 0.4;
// A vertical funnel's band is at most this share of the width, as before (60%).
const FUNNEL_BAND_MAX_SHARE = 0.6;
// Each stage is a step deeper of the funnel's colour, from the first opacity step to full:
// opacity.500 (32%) in light, opacity.600 (48%) in dark, where 32% looks muddy on a dark card.
const FUNNEL_STAGE_OPACITY = {
  light: [
    opacity[500],
    opacity[600],
    opacity[700],
    opacity[800],
    opacity[900],
    opacity[1000],
    opacity[1100],
    opacity[1200],
    opacity[1300],
  ],
  dark: [
    opacity[600],
    opacity[700],
    opacity[800],
    opacity[900],
    opacity[1000],
    opacity[1100],
    opacity[1200],
    opacity[1300],
  ],
} as const;

export {
  componentIds,
  NAME_KEY,
  VALUE_KEY,
  FUNNEL_STAGE_GAP,
  FUNNEL_CORNER_RADIUS,
  FUNNEL_MIN_THICKNESS,
  FUNNEL_LABEL_GAP,
  FUNNEL_CHIP_HEIGHT,
  FUNNEL_CHIP_PADDING_X,
  FUNNEL_NAME_MAX_SHARE,
  FUNNEL_BAND_MAX_SHARE,
  FUNNEL_STAGE_OPACITY,
};
