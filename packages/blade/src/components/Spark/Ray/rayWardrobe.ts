/**
 * Ray's wardrobe hook. Ray Studio's films draw what he wears after they've drawn him, through a module they ask for
 * (`$h.mod('rayWear')`). Blade doesn't ship the wardrobe yet: it's in the character, but it isn't released in Blade till it's
 * designed as a component. So every film gets this stand-in, which draws nothing. That component plugs in here later.
 */
const wearStandIn = (): Record<string, unknown> => ({
  WEAR: { q: { hair: 'none', eyewear: 'none', outfit: 'none' } },
  wearMsg: (): void => undefined,
  wearDraw: (): void => undefined,
});

export { wearStandIn };
