/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-var-requires */
// A new colour scheme or scale hands the stage's engine a new comp (load: its GPU context and programs kept). load() keeps the
// player's look hook, so a voice look up, or morphing out, stayed on the new comp with its new states not knowing it was there:
// the chat background's strip frozen mid-morph, or gone till it listened again (the PR review). A reused engine starts with no look,
// as a new one does.

// (a module of its own: its helpers don't share the test files' global scope)
export {};

const setup = (): { FreshStage: any } => {
  (window as any).requestAnimationFrame = (): number => 1;
  (window as any).cancelAnimationFrame = (): void => undefined;
  jest
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(((type: string) =>
      type === 'webgl2' ? { getExtension: () => null, getParameter: () => '' } : null) as any);
  let mod: any;
  jest.isolateModules(() => {
    mod = require('../FreshStage');
  });
  return mod;
};

describe('FreshStage.mount on its engine again (a new colour scheme or scale)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('takes the new comp on the same engine with no look left on it', () => {
    const { FreshStage } = setup();
    const look = jest.fn();
    const engine = {
      ok: true,
      player: { seek: jest.fn(), look },
      load: jest.fn(() => true),
      setRunning: jest.fn(),
      destroy: jest.fn(),
      sharpness: jest.fn(),
      stats: {},
      drawn: () => 0,
    };
    const create = jest.fn(() => engine);
    const stage = new FreshStage(document.createElement('div'), create, {});
    expect(stage.mount({ doc: { id: 'light' }, opts: {} })).toBe(engine);
    // (the component's states put their voice look on it)
    engine.player.look({ shape: 'voice' });
    look.mockClear();
    // a new colour scheme: the same engine, its new comp, and its look gone
    expect(stage.mount({ doc: { id: 'dark' }, opts: {} })).toBe(engine);
    expect(create).toHaveBeenCalledTimes(1);
    expect(engine.load).toHaveBeenCalledWith({ doc: { id: 'dark' }, opts: {} });
    expect(look).toHaveBeenCalledWith(null);
  });

  it('an engine that can’t take the new comp goes, and the new one is made on a new canvas (the old one keeps its lost context)', () => {
    const { FreshStage } = setup();
    const engineOf = (canLoad: boolean): any => ({
      ok: true,
      player: { seek: jest.fn(), look: jest.fn() },
      load: jest.fn(() => canLoad),
      setRunning: jest.fn(),
      destroy: jest.fn(),
      sharpness: jest.fn(),
      stats: {},
      drawn: () => 0,
    });
    const first = engineOf(false);
    const second = engineOf(true);
    const create = jest
      .fn()
      .mockImplementationOnce(() => first)
      .mockImplementationOnce(() => second);
    const box = document.createElement('div');
    const stage = new FreshStage(box, create, {});
    expect(stage.mount({ doc: { id: 'light' }, opts: {} })).toBe(first);
    const firstCanvas = create.mock.calls[0][0].canvas;
    expect(stage.mount({ doc: { id: 'dark' }, opts: { alpha: true } })).toBe(second);
    expect(first.destroy).toHaveBeenCalled();
    const secondCanvas = create.mock.calls[1][0].canvas;
    expect(secondCanvas).not.toBe(firstCanvas);
    // (in its place in the box: the old one gone)
    expect(box.contains(secondCanvas)).toBe(true);
    expect(box.contains(firstCanvas)).toBe(false);
  });
});
