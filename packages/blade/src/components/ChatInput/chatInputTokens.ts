import { size } from '~tokens/global';

const chatInputBorderRadius = 'large' as const;

const chatInputMaxTextAreaHeight = 200;

const chatInputSuggestionCycleInterval = 4000;

/**
 * The one-row bar: `default` is `variant="compact"`, `floating` is `variant="floating"`. Each has the height
 * of the box inside its border, and the size of the paperclip or "+", mic and Send in it. The text padding and
 * the button insets come from these two values (see `getChatInputCompactLayout`), so the text and
 * the buttons stay centred.
 *
 * The border is not part of the height. On web BaseInput draws it as an outer box-shadow, and on
 * React Native it sits around the box.
 */
const chatInputCompactRow: Record<
  'default' | 'floating',
  { height: number; buttonSize: 'small' | 'xsmall' }
> = {
  default: { height: size[44], buttonSize: 'xsmall' },
  floating: { height: size[56], buttonSize: 'small' },
};

/**
 * How much the floating bar grows while it has focus: 4 px wider and 2 px taller, half on each
 * side, as in the V3 ask bar (618 x 56 to 622 x 58).
 */
const chatInputFocusGrow = { width: size[4], height: size[2] } as const;

/**
 * How long the ambient border's streak takes to go once around the box. This is a slow, steady
 * loop rather than a transition, so it is a component constant instead of a motion token (Blade's
 * duration tokens stop at 640 ms).
 */
const chatInputAmbientBorderLoopDuration = 15000;

/**
 * Size, in px, of the elliptical hover glow that follows the pointer along the border
 */
const chatInputHoverGlowSize = { width: 200, height: 94 } as const;

/**
 * How near, in px, the pointer must be for the hover glow. Within `full` of the box it is at full
 * strength; it fades in over the next `fade` px as the pointer approaches.
 */
const chatInputHoverGlowReach = { full: 24, fade: 90 } as const;

/**
 * Width of the slash command list, matching the AI Elements design.
 */
const chatInputCommandMenuWidth = '360px';

export {
  chatInputBorderRadius,
  chatInputMaxTextAreaHeight,
  chatInputSuggestionCycleInterval,
  chatInputCompactRow,
  chatInputFocusGrow,
  chatInputAmbientBorderLoopDuration,
  chatInputCommandMenuWidth,
  chatInputHoverGlowSize,
  chatInputHoverGlowReach,
};
