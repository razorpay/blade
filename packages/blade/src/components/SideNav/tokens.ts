import type { Theme } from '~components/BladeProvider';
import { size } from '~tokens/global';
import { makeMotionTime } from '~utils';

const classes = {
  SHOW_WHEN_COLLAPSED: 'show-when-collapsed',
  HIDE_WHEN_COLLAPSED: 'hide-when-collapsed',
  COLLAPSED: 'collapsed',
  TRANSITIONING: 'transitioning',
  L1_ITEM_WRAPPER: 'l1-item-wrapper',
  SHOW_ON_LINK_HOVER: 'show-on-link-hover',
  STYLED_NAV_LINK: 'styled-nav-link',
  // Prefixed, so a consumer's own element inside SideNav can never carry the same class and get hidden on collapse
  SIDE_NAV_VISIBILITY: '__blade-side-nav-visibility',
  NAV_LINK_TRAILING: '__blade-side-nav-link-trailing',
} as const;

const SKIP_NAV_ID = 'blade-side-nav-skip';

const COLLAPSED_L1_WIDTH = size['56'];
const SIDE_NAV_EXPANDED_L1_WIDTH_XL = size['264'];
const SIDE_NAV_EXPANDED_L1_WIDTH_BASE = size['240'];
const NAV_ITEM_HEIGHT = size['40'];

// Trailing slot of SideNavLink sits this far from the end of the item. Same as the horizontal padding of the item, so it mirrors the leading icon
const NAV_LINK_TRAILING_INSET = 'spacing.4';
// Space kept between the title and the trailing slot, so a long title truncates before it
const NAV_LINK_TRAILING_GAP = size['12'];

// This is the delay after which transition cleanup happens for rare cases where transitionEnd is not triggered
const TRANSITION_CLEANUP_DELAY = 300; // A little more than the duration of transition end

const HOVER_AGAIN_DELAY = 500;

// Delay between mouse out from L1 and L1 collapsing again
const L1_EXIT_HOVER_DELAY = 150;

const getNavItemTransition = ({ motion }: Theme): string => {
  return `background-color ${makeMotionTime(motion.duration['2xquick'])} ${motion.easing.standard}`;
};

export {
  SKIP_NAV_ID,
  classes,
  COLLAPSED_L1_WIDTH,
  SIDE_NAV_EXPANDED_L1_WIDTH_XL,
  SIDE_NAV_EXPANDED_L1_WIDTH_BASE,
  NAV_ITEM_HEIGHT,
  NAV_LINK_TRAILING_INSET,
  NAV_LINK_TRAILING_GAP,
  TRANSITION_CLEANUP_DELAY,
  HOVER_AGAIN_DELAY,
  getNavItemTransition,
  L1_EXIT_HOVER_DELAY,
};
