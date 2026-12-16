/* eslint-disable @typescript-eslint/no-explicit-any */
// `wear`: his wardrobe's code is loaded only for a Ray given something to wear (once for the page), a dressed Ray waits for it before
// he first appears, and a change while he's up is sent on to his own Ray and his films (no new director); 'none' takes it off. On a
// stand-in wardrobe (its module is Ray Studio's, drawn on a canvas jsdom doesn't have).
import { RayMount } from '../RayMount';
import type { RayMountOptions } from '../RayMount';
import { LAZY } from '../engine';
import { RayEntrance } from '../RayEntrance';
import { loadWardrobe, wearQ, wearStandIn } from '../rayWardrobe';

beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation();
  // no frames run: these check what he's told to wear, not what he draws (jsdom has no Path2D, so a frame that came due on a
  // slow machine, before a test was done with him, drew and failed it)
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
});
afterAll(() => jest.restoreAllMocks());

const base: RayMountOptions = {
  entrance: 'none',
  state: 'idle',
  idle: 'rest',
  size: 'small',
  isHidden: false,
  shouldReactToPointer: false,
  colorScheme: 'light',
  isOffline: false,
  isListening: false,
};

const NONE = { hair: 'none', eyewear: 'none', outfit: 'none' } as const;

// the wardrobe's module, as LAZY.rayWear loads it: a factory making one copy per film (and one for his own Ray)
const made: { host: unknown; wearMsg: jest.Mock; wearDraw: jest.Mock }[] = [];
const create = jest.fn((host: unknown) => {
  const copy = { host, WEAR: { q: { ...NONE } }, wearMsg: jest.fn(), wearDraw: jest.fn() };
  made.push(copy);
  return copy;
});
const load = jest.spyOn(LAZY, 'rayWear');
let shouldFail = false;
load.mockImplementation(() =>
  shouldFail ? Promise.reject(new Error('its chunk failed')) : Promise.resolve(create as any),
);

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const mounts: { mount: any; root: HTMLElement }[] = [];
const mountRay = (options: Partial<RayMountOptions> = {}): any => {
  const root = document.createElement('div');
  document.body.append(root);
  const mount = new RayMount(root, { ...base, ...options }) as any;
  mounts.push({ mount, root });
  return mount;
};
// a film he has (its host only takes messages here; leaving, so it isn't let go of as what he wants changes)
const filmOf = (mount: any, id = 'search'): { send: jest.Mock } => {
  const host = { send: jest.fn(), dispose: jest.fn(), layer: document.createElement('div') };
  mount.films[id] = { id, host, ready: true, going: true, shownAt: 0, startTick: 0 };
  return host;
};

afterEach(() => {
  mounts.splice(0).forEach(({ mount, root }) => {
    mount.films = {}; // (the stand-in films aren't parked)
    mount.dispose();
    root.remove();
  });
});

// (in order: the wardrobe's module, once loaded, stays loaded for the page)
describe('RayMount `wear`', () => {
  it("doesn't load the wardrobe for a plain Ray, or one whose every item is 'none'", async () => {
    const plain = mountRay();
    const none = mountRay({ wear: { ...NONE } });
    plain.update({ state: 'searching' });
    none.update({ wear: { ...NONE }, state: 'searching' });
    await settled();
    expect(load).not.toHaveBeenCalled();
    expect(plain.wearWait).toBeNull(); // (nothing to wait for: he appears at once)
    const film = filmOf(plain);
    plain.dress(plain.films.search);
    expect(film.send).not.toHaveBeenCalledWith(expect.objectContaining({ ray: 'wear' }));
  });

  it("shows a dressed Ray without it when it fails to load (he isn't kept waiting)", async () => {
    shouldFail = true;
    const mount = mountRay({ wear: { hair: 'spiky' } });
    expect(mount.wearWait).not.toBeNull(); // (nothing drawn meanwhile)
    await settled();
    expect(mount.wearWait).toBeNull(); // (shown, without it)
    expect(load).toHaveBeenCalledTimes(1);
    expect(create).not.toHaveBeenCalled();
    shouldFail = false;
    load.mockClear();
  });

  it('loads it once for the page (a failed load tried again), waits for it before a dressed Ray first appears, and puts it on him by its Ray Studio ids', async () => {
    const mount = mountRay({ wear: { hair: 'curly', eyewear: 'sunglasses', outfit: 'cape' } });
    expect(mount.wearWait).not.toBeNull();
    await settled();
    expect(mount.wearWait).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
    expect(made).toHaveLength(1);
    expect(made[0].wearMsg).toHaveBeenLastCalledWith({
      q: { hair: 'curly2', eyewear: 'shades2', outfit: 'cape' },
    });
    // (his wardrobe's copy is on a window of its own: Ray Studio's puts itself on its window, for the studio's tests)
    expect((made[0].host as any).env.window).not.toBe(window);
    // another dressed Ray: no second load, and no wait (it's in)
    const next = mountRay({ wear: { eyewear: 'pixel' } });
    expect(next.wearWait).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
    expect(made[1].wearMsg).toHaveBeenLastCalledWith({
      q: { hair: 'none', eyewear: 'pixel', outfit: 'none' },
    });
  });

  it("sends a change on to his own Ray and his films while he's up, and 'none' takes it off", () => {
    const mount = mountRay();
    const film = filmOf(mount);
    mount.update({ wear: { hair: 'cloud', eyewear: 'classic' } });
    const ids = { hair: 'curly', eyewear: 'shades', outfit: 'none' };
    expect(film.send).toHaveBeenCalledWith({ ray: 'wear', q: ids });
    const own = made[made.length - 1];
    expect(own.wearMsg).toHaveBeenLastCalledWith({ q: ids });
    film.send.mockClear();
    mount.update({ wear: { hair: 'cloud', eyewear: 'classic' }, state: 'searching' }); // (the same: not sent again)
    expect(film.send).not.toHaveBeenCalledWith(expect.objectContaining({ ray: 'wear' }));
    mount.update({ wear: { hair: 'none', eyewear: 'none', outfit: 'none' } });
    expect(film.send).toHaveBeenCalledWith({ ray: 'wear', q: NONE });
    expect(own.wearMsg).toHaveBeenLastCalledWith({ q: NONE });
    // a film he takes on after: told it's nothing (one from another Ray's, filmPool, may have been dressed)
    const later = filmOf(mount, 'writing');
    mount.dress(mount.films.writing);
    expect(later.send).toHaveBeenCalledWith({ ray: 'wear', q: NONE });
  });

  it('dresses the films he takes on after it was put on, and lends it to the landing dash', () => {
    jest.spyOn(RayEntrance.prototype, 'tick').mockReturnValue(false); // (no 2D canvas to draw the dash on)
    const mount = mountRay({ wear: { outfit: 'aloha' }, entrance: 'dash' });
    const film = filmOf(mount, 'coffee');
    mount.dress(mount.films.coffee);
    expect(film.send).toHaveBeenCalledWith({
      ray: 'wear',
      q: { hair: 'none', eyewear: 'none', outfit: 'aloha' },
    });
    mount.entranceFrame(performance.now());
    expect(mount.entrance.wear).toBe(made[made.length - 1]);
  });

  it('with reduced motion, draws his still again for a while after it goes on (its pictures decode as they are first drawn)', () => {
    const was = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
    })) as any;
    const mount = mountRay();
    expect(mount.wearStills).toBe(0);
    mount.update({ wear: { outfit: 'grey' } });
    expect(mount.wearStills).toBeGreaterThan(10);
    window.matchMedia = was;
  });
});

describe('rayWardrobe', () => {
  it("names each item as Ray Studio's wardrobe does, by its id there", () => {
    expect(wearQ(undefined)).toBeNull();
    expect(wearQ({})).toBeNull();
    expect(wearQ({ ...NONE })).toBeNull();
    expect(wearQ({ hair: 'spiky' })).toEqual({ hair: 'spiky', eyewear: 'none', outfit: 'none' });
    expect(wearQ({ hair: 'curly', eyewear: 'sunglasses' })).toMatchObject({
      hair: 'curly2',
      eyewear: 'shades2',
    });
    expect(wearQ({ hair: 'cloud', eyewear: 'classic', outfit: 'grey' })).toEqual({
      hair: 'curly',
      eyewear: 'shades',
      outfit: 'grey',
    });
  });

  it("gives a film a stand-in that draws nothing till it's told to wear something, then its own copy", async () => {
    await loadWardrobe(); // (loaded for the page: above, or now)
    const host = {};
    const standIn = wearStandIn(host as any) as any;
    expect(standIn.WEAR.q).toEqual(NONE);
    made.length = 0;
    standIn.wearMsg({ ray: 'wear', q: { ...NONE } }); // (nothing: no copy made)
    standIn.wearDraw('ctx');
    expect(made).toHaveLength(0);
    standIn.wearMsg({ ray: 'wear', q: { hair: 'slick', eyewear: 'none', outfit: 'none' } });
    expect(made).toHaveLength(1);
    expect(made[0].host).toBe(host); // (the film's own, as each film had its own)
    expect(made[0].wearMsg).toHaveBeenCalledTimes(1);
    standIn.wearDraw('ctx', 'f');
    expect(made[0].wearDraw).toHaveBeenCalledWith('ctx', 'f');
    standIn.wearMsg({ ray: 'wear', q: { ...NONE } }); // (taken off: its copy told so)
    expect(made[0].wearMsg).toHaveBeenLastCalledWith({ ray: 'wear', q: NONE });
  });
});
