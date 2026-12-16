import { ChatStates } from '../chatStates';
import type { ChatAnchors, ChatDriver } from '../chatDriver';
import type { FreshDoc, FreshEngine } from '../../RazorSenseEngine';

// With reduced motion (settle(), drawn on each state change), an outcome follows the animated strip's rules (frame()): it shows once
// the strip is at rest, online and the voice look down, and until then it waits, showing on the redraw that finds it can. It's
// remembered as played only once it shows (the PR review: set while listening it showed over the voice look, and one set offline,
// mid-answer or while listening never showed).

jest.mock('../outcome', () => ({
  outcomeMap: () => ({ k: 1, dx: 0, dy: 0 }),
  spliceOutcome: (doc: unknown, outcome: string) =>
    outcome === 'error' ? { doc, t0: 20, t1: 23.7 } : { doc, t0: 10, t1: 13.7 },
}));

// the voice look, stood in for: up or down at once
jest.mock('../voiceBottom', () => ({
  VoiceBottom: class {
    public motion = {
      u: 0,
      reset(): void {
        this.u = 0;
      },
    };

    public look = { shape: 'voice' };

    public compose = (doc: unknown): unknown => doc;

    public frame(_dt: number, _s: number, want: boolean): void {
      this.motion.u = want ? 1 : 0;
    }
  },
}));

/** enough microtask turns for a dynamic import to land */
const flush = (): Promise<void> =>
  Array.from({ length: 10 }).reduce<Promise<void>>(
    (turn) => turn.then(() => undefined),
    Promise.resolve(),
  );

const VOICE_LOOK = { shape: 'voice' };

const make = (): {
  states: ChatStates;
  driver: ChatDriver & Record<string, jest.Mock>;
  anchors: ChatAnchors;
  engine: { load: jest.Mock; player: { look: jest.Mock; tools: unknown } };
  strip: { isSettled: boolean };
} => {
  // (the strip at rest once the answer has settled and while no outcome shows)
  const strip = { isSettled: true, isShowing: false };
  const engine = { load: jest.fn(() => true), player: { look: jest.fn(), tools: {} } };
  const driver = ({
    setDrop: jest.fn(),
    isAtRest: () => strip.isSettled && !strip.isShowing,
    restComp: () => 'c3',
    hurryOutcome: jest.fn(),
    endOutcome: jest.fn(() => {
      strip.isShowing = false;
    }),
    holdOutcome: jest.fn(),
    playOutcome: jest.fn(() => {
      strip.isShowing = true;
    }),
  } as unknown) as ChatDriver & Record<string, jest.Mock>;
  const anchors = ({
    bar: { top: 600, width: 840, height: 60 },
    input: [756, 885],
    leaveAt: 800,
  } as unknown) as ChatAnchors;
  const states = new ChatStates(
    (engine as unknown) as FreshEngine,
    ({} as unknown) as FreshDoc,
    {},
    'light',
    1,
    undefined,
    {},
  );
  return { states, driver, anchors, engine, strip };
};

/** its outcomes' chunk in (as fetched while it thinks) */
const withOutcomes = async (states: ChatStates): Promise<void> => {
  window.requestIdleCallback = ((cb: () => void) => {
    cb();
    return 1;
  }) as typeof window.requestIdleCallback;
  states.prefetchOutcome();
  await flush();
};

describe('ChatStates.settle (reduced motion): an outcome waits till it can show', () => {
  it('set while listening, it waits for the voice look to go, then shows its moment as listening ends', async () => {
    const { states, driver, anchors, engine } = make();
    await withOutcomes(states);
    // listening: the voice look's chunk in, then up
    states.inputs = { isOffline: false, isListening: true };
    states.settle(driver, anchors);
    await flush();
    states.settle(driver, anchors);
    expect(engine.player.look).toHaveBeenLastCalledWith(VOICE_LOOK);
    // the answer's outcome comes in while it still listens: it waits, the voice look stays up
    states.inputs = { isOffline: false, isListening: true, outcome: 'success' };
    states.settle(driver, anchors);
    expect(driver.playOutcome).not.toHaveBeenCalled();
    expect(engine.player.look).toHaveBeenLastCalledWith(VOICE_LOOK);
    // listening ends: the voice look goes and the outcome shows on the same redraw
    states.inputs = { isOffline: false, isListening: false, outcome: 'success' };
    states.settle(driver, anchors);
    expect(engine.player.look).toHaveBeenLastCalledWith(null);
    expect(driver.playOutcome).toHaveBeenCalledTimes(1);
    expect(driver.playOutcome).toHaveBeenLastCalledWith(10, expect.closeTo(3.7, 5));
    expect(driver.holdOutcome).toHaveBeenCalledTimes(1);
    states.destroy();
  });

  it('shown, it keeps the voice look waiting till its moment ends', async () => {
    const { states, driver, anchors, engine } = make();
    await withOutcomes(states);
    states.inputs = { isOffline: false, isListening: true };
    states.settle(driver, anchors);
    await flush();
    states.inputs = { isOffline: false, isListening: false, outcome: 'error' };
    states.settle(driver, anchors);
    expect(driver.playOutcome).toHaveBeenLastCalledWith(20, expect.closeTo(3.7, 5));
    // listening again while its moment shows: the voice look waits
    states.inputs = { isOffline: false, isListening: true, outcome: 'error' };
    states.settle(driver, anchors);
    expect(engine.player.look).not.toHaveBeenCalledWith(VOICE_LOOK);
    // its moment over (its timer ends it, then redraws): the voice look up
    driver.endOutcome();
    states.settle(driver, anchors);
    expect(engine.player.look).toHaveBeenLastCalledWith(VOICE_LOOK);
    expect(driver.playOutcome).toHaveBeenCalledTimes(1);
    states.destroy();
  });

  it('set before the answer has settled, it shows once the strip is at rest', async () => {
    const { states, driver, anchors, strip } = make();
    await withOutcomes(states);
    // (the outcome comes with the answer: its redraw runs before the answer settles the strip)
    strip.isSettled = false;
    states.inputs = { isOffline: false, isListening: false, outcome: 'success' };
    states.settle(driver, anchors);
    expect(driver.playOutcome).not.toHaveBeenCalled();
    strip.isSettled = true;
    states.settle(driver, anchors);
    expect(driver.playOutcome).toHaveBeenCalledTimes(1);
    // (and once only)
    driver.endOutcome();
    states.settle(driver, anchors);
    expect(driver.playOutcome).toHaveBeenCalledTimes(1);
    states.destroy();
  });

  it('set offline, it shows once back online', async () => {
    const { states, driver, anchors } = make();
    await withOutcomes(states);
    states.inputs = { isOffline: true, isListening: false, outcome: 'error' };
    states.settle(driver, anchors);
    expect(driver.playOutcome).not.toHaveBeenCalled();
    states.inputs = { isOffline: false, isListening: false, outcome: 'error' };
    states.settle(driver, anchors);
    expect(driver.playOutcome).toHaveBeenCalledTimes(1);
    expect(driver.playOutcome).toHaveBeenLastCalledWith(20, expect.closeTo(3.7, 5));
    states.destroy();
  });

  it('cleared while it waits, nothing shows', async () => {
    const { states, driver, anchors } = make();
    await withOutcomes(states);
    states.inputs = { isOffline: true, isListening: false, outcome: 'success' };
    states.settle(driver, anchors);
    states.inputs = { isOffline: false, isListening: false, outcome: undefined };
    states.settle(driver, anchors);
    expect(driver.playOutcome).not.toHaveBeenCalled();
    states.destroy();
  });
});
