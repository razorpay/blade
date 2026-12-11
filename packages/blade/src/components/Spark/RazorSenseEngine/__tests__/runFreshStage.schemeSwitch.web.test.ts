/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-var-requires, @typescript-eslint/no-empty-function */
// A new color scheme downloads its comp then (each comp is a chunk of its own): till it's in, the comp that's drawn stays up on
// its canvas, on the same stage and GPU context. No still stands in meanwhile, so nothing blinks; the new comp takes the stage
// over once it's in.

type Turn = { go: () => unknown };

class FakeStage {
  onShown: () => void;
  destroy = jest.fn();
  private drawn = false;
  constructor(_box: Element, _create: unknown, callbacks: { onShown: () => void }) {
    this.onShown = () => {
      this.drawn = true;
      callbacks.onShown();
    };
  }
  setOnError(): void {}
  setOnShown(onShown: () => void): void {
    const shown = this.onShown;
    this.onShown = () => {
      shown();
      onShown();
    };
  }
  setOnHeld(): void {}
  hasEngine(): boolean {
    return true;
  }
  hasDrawn(): boolean {
    return this.drawn;
  }
  isRunning(): boolean {
    return true;
  }
  waitsOnGpu(): boolean {
    return false;
  }
}

const setup = (): { runFreshStage: any; turns: Turn[] } => {
  const turns: Turn[] = [];
  let runFreshStage: any;
  jest.isolateModules(() => {
    jest.doMock('../FreshStage', () => ({
      ...jest.requireActual('../FreshStage'),
      FreshStage: FakeStage,
      measureScreen: () => undefined,
    }));
    jest.doMock('../gpuCheck', () => ({
      ...jest.requireActual('../gpuCheck'),
      whyCantAnimate: () => null,
    }));
    jest.doMock('../startQueue', () => ({
      waitForTurn: (_box: Element, go: Turn['go']) => {
        turns.push({ go });
        return () => undefined;
      },
    }));
    jest.doMock('../loadFreshEngine', () => ({
      loadFreshEngine: () => Promise.resolve(jest.fn()),
    }));
    ({ runFreshStage } = require('../runFreshStage'));
  });
  return { runFreshStage, turns };
};

const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.resolve();
  }
};

describe('runFreshStage: a new color scheme', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.resetModules();
  });

  it('keeps the drawn comp up, with no still, till the new comp is in; then the new comp takes its stage over', async () => {
    const { runFreshStage, turns } = setup();
    const box = document.createElement('div');
    // (in view: jsdom lays nothing out, so its box is given a place on screen)
    box.getBoundingClientRect = () => ({ top: 10, bottom: 100, left: 10, right: 100 } as any);
    document.body.append(box);
    const stageRef = { current: null as any };
    const common = {
      moduleName: 'Test',
      getBox: () => box,
      stageRef,
      onFail: jest.fn(),
      onRelease: jest.fn(),
    };

    // light: drawn
    const startLight = jest.fn(() => true);
    const stopLight = runFreshStage({
      ...common,
      loadComps: () => Promise.resolve('light comp'),
      start: startLight,
      onWaiting: jest.fn(),
    });
    await flush();
    turns[0].go();
    const stage = stageRef.current;
    stage.onShown();
    expect(startLight).toHaveBeenCalledWith(stage, 'light comp');

    // dark: its comp still downloading
    let darkIn: (comp: string) => void = () => undefined;
    const startDark = jest.fn(() => true);
    const onWaiting = jest.fn();
    stopLight();
    const stopDark = runFreshStage({
      ...common,
      loadComps: () =>
        new Promise<string>((resolve) => {
          darkIn = resolve;
        }),
      start: startDark,
      onWaiting,
    });
    jest.advanceTimersByTime(3000);
    await flush();
    expect(onWaiting).not.toHaveBeenCalledWith(true);
    expect(stage.destroy).not.toHaveBeenCalled();
    expect(stageRef.current).toBe(stage);

    // in: the same stage takes it
    darkIn('dark comp');
    await flush();
    expect(startDark).toHaveBeenCalledWith(stage, 'dark comp');
    expect(turns).toHaveLength(1);
    expect(stage.destroy).not.toHaveBeenCalled();
    expect(onWaiting).not.toHaveBeenCalledWith(true);
    stopDark();
    jest.advanceTimersByTime(10);
    box.remove();
  });

  it('frees the drawn comp’s stage when the new comp can’t download (offline): its still, with no GPU context left behind', async () => {
    const { runFreshStage, turns } = setup();
    const box = document.createElement('div');
    box.getBoundingClientRect = () => ({ top: 10, bottom: 100, left: 10, right: 100 } as any);
    document.body.append(box);
    const stageRef = { current: null as any };
    const common = { moduleName: 'Test', getBox: () => box, stageRef, onRelease: jest.fn() };
    const stopLight = runFreshStage({
      ...common,
      loadComps: () => Promise.resolve('light comp'),
      start: () => true,
      onFail: jest.fn(),
    });
    await flush();
    turns[0].go();
    const stage = stageRef.current;
    stage.onShown();

    stopLight();
    const onFail = jest.fn();
    runFreshStage({
      ...common,
      loadComps: () => Promise.reject(new Error('Loading chunk failed')),
      start: jest.fn(() => true),
      onFail,
    });
    await flush();
    jest.advanceTimersByTime(10);
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(stage.destroy).toHaveBeenCalled();
    expect(stageRef.current).toBeNull();
    box.remove();
  });
});

export {};
