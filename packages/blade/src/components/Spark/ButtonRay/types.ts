import type { RayState } from '../Ray/types';

/**
 * What Ray does on a button with `hoverEffect="ray-<action>"`. 'investigate': flow 9's "Investigate with Ray", he whips out his magnifying glass
 * and searches. More to come.
 */
const BUTTON_RAY_VARIANTS = ['investigate'] as const;
type ButtonRayVariant = typeof BUTTON_RAY_VARIANTS[number];
/** what Ray does while each is hovered: his film for it is fetched with the hover's code */
const BUTTON_RAY_STATES: Record<ButtonRayVariant, RayState> = { investigate: 'searching' };

type ButtonRayProps = {
  isEnabled: boolean;
  variant: ButtonRayVariant;
  /** the button's size: the gap between its label and Ray is tuned per size */
  size: 'xsmall' | 'small' | 'medium' | 'large';
};

export { BUTTON_RAY_VARIANTS, BUTTON_RAY_STATES };
export type { ButtonRayVariant, ButtonRayProps };
