import { LAZY } from './engine';
import type { SharedFactory } from './engineTypes';
import type { RayWear } from './types';

/**
 * Ray's wardrobe (`wear`): Ray Studio's hair, eyewear and outfits, drawn on him by its own module (engine/shared/rayWear), which
 * only a Ray given something to wear loads (once for the page, in a chunk of its own). Until then, and for every Ray without
 * `wear`, his films get a stand-in that draws nothing: plain Rays never download it.
 */

/** what his films and his own Ray are told to wear: Ray Studio's ids for each item ('none': nothing there) */
type WearQ = { hair: string; eyewear: string; outfit: string };

const NONE_Q: WearQ = { hair: 'none', eyewear: 'none', outfit: 'none' };

/** The wardrobe, made for one film or his own Ray: told what to wear, it draws it on him after he's drawn. */
type Wardrobe = {
  wearMsg: (message: unknown) => void;
  wearDraw: (...args: unknown[]) => void;
};

/** Nothing to wear: every item 'none' (or not given). */
const isBare = (q: Partial<WearQ>): boolean =>
  (q.hair ?? 'none') === 'none' &&
  (q.eyewear ?? 'none') === 'none' &&
  (q.outfit ?? 'none') === 'none';

// `wear` names each item as Ray Studio's wardrobe does (its `name`, lower case); its id there where that differs
const HAIR_IDS: Record<string, string> = { curly: 'curly2', cloud: 'curly' };
const EYEWEAR_IDS: Record<string, string> = { sunglasses: 'shades2', classic: 'shades' };

/** What `wear` asks him to wear, as Ray Studio's ids, or null when it's nothing at all (no `wear`, or every item 'none'). */
const wearQ = (wear: RayWear | undefined): WearQ | null => {
  if (!wear || isBare(wear)) return null;
  const { hair = 'none', eyewear = 'none', outfit = 'none' } = wear;
  return { hair: HAIR_IDS[hair] ?? hair, eyewear: EYEWEAR_IDS[eyewear] ?? eyewear, outfit };
};

let factory: SharedFactory | null = null;
let loading: Promise<SharedFactory> | null = null;

/** The wardrobe's module, loaded once for the page (a failed load is tried again by the next Ray that asks). */
const loadWardrobe = (): Promise<SharedFactory> => {
  loading ??= LAZY.rayWear().then(
    (create: SharedFactory) => {
      factory = create;
      return create;
    },
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
};

/** The wardrobe's factory once it's loaded, else null. */
const wardrobe = (): SharedFactory | null => factory;

/**
 * What a film gets for `$h.mod('rayWear')`: nothing drawn till it's first told to wear something with the wardrobe loaded, then
 * the wardrobe itself (made for this film then, as each film had its own). Films only take `WEAR` in their destructure.
 */
const wearStandIn = (host: Parameters<SharedFactory>[0]): Record<string, unknown> => {
  let worn: Wardrobe | null = null;
  return {
    WEAR: { q: { ...NONE_Q } },
    wearMsg: (message: { q?: Partial<WearQ> }): void => {
      if (!worn && factory && message.q && !isBare(message.q)) worn = factory(host) as Wardrobe;
      worn?.wearMsg(message);
    },
    wearDraw: (...args: unknown[]): void => {
      worn?.wearDraw(...args);
    },
  };
};

export { NONE_Q, wearQ, loadWardrobe, wardrobe, wearStandIn };
export type { WearQ, Wardrobe };
