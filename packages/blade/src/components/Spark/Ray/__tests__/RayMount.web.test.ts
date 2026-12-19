/* eslint-disable @typescript-eslint/no-explicit-any */
import { RayMount } from '../RayMount';
import { takeFilm } from '../filmPool';
import type { RayMountOptions } from '../RayMount';

// (jsdom has no 2D canvas: his drawing is a no-op here, and only where he starts is looked at)
beforeAll(() => jest.spyOn(console, 'error').mockImplementation());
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

const actOf = (options: RayMountOptions): unknown => {
  const root = document.createElement('div');
  document.body.append(root);
  const mount = new RayMount(root, options);
  const { act } = mount.debug.holder as { act: string };
  mount.dispose();
  root.remove();
  return act;
};

describe('RayMount', () => {
  describe('voice preparation', () => {
    let mount: RayMount;
    let root: HTMLDivElement;
    let callbacks: (() => void)[];
    let previousIdle: PropertyDescriptor | undefined;
    let previousAudio: PropertyDescriptor | undefined;
    let context: any;
    let createContext: jest.Mock;

    const stream = (): MediaStream => ({ getAudioTracks: () => [{}] } as unknown as MediaStream);

    beforeEach(() => {
      callbacks = [];
      previousIdle = Object.getOwnPropertyDescriptor(window, 'requestIdleCallback');
      previousAudio = Object.getOwnPropertyDescriptor(window, 'AudioContext');
      Object.defineProperty(window, 'requestIdleCallback', {
        configurable: true,
        value: (callback: () => void) => callbacks.push(callback),
      });
      context = {
        createAnalyser: jest.fn(() => ({ fftSize: 0 })),
        createMediaStreamSource: jest.fn(() => ({ connect: jest.fn(), disconnect: jest.fn() })),
        resume: jest.fn(() => Promise.resolve()),
        suspend: jest.fn(() => Promise.resolve()),
        close: jest.fn(() => Promise.resolve()),
      };
      createContext = jest.fn(() => context);
      Object.defineProperty(window, 'AudioContext', { configurable: true, value: createContext });
      root = document.createElement('div');
      document.body.append(root);
      mount = new RayMount(root, base);
    });

    afterEach(() => {
      mount.dispose();
      root.remove();
      if (previousIdle) Object.defineProperty(window, 'requestIdleCallback', previousIdle);
      else Reflect.deleteProperty(window, 'requestIdleCallback');
      if (previousAudio) Object.defineProperty(window, 'AudioContext', previousAudio);
      else Reflect.deleteProperty(window, 'AudioContext');
    });

    it('waits for idle preparation before attaching a voice', () => {
      const voice = stream();
      mount.setVoiceStream(voice);
      expect((mount as any).listen()).toBeNull();
      expect(createContext).not.toHaveBeenCalled();
      callbacks.forEach((callback) => callback());
      expect((mount as any).listen()).not.toBeNull();
      expect(context.createMediaStreamSource).toHaveBeenCalledWith(voice);
      expect(createContext).toHaveBeenCalledTimes(1);
    });

    it('ignores idle preparation for a replaced or removed stream', () => {
      mount.setVoiceStream(stream());
      mount.setVoiceStream(stream());
      mount.setVoiceStream(null);
      callbacks.forEach((callback) => callback());
      expect(createContext).not.toHaveBeenCalled();
      expect((mount as any).listen()).toBeNull();
    });

    it('does not retry a failed context in a frame', () => {
      createContext.mockImplementationOnce(() => {
        throw new Error('Audio unavailable');
      });
      mount.setVoiceStream(stream());
      callbacks.forEach((callback) => callback());
      expect((mount as any).listen()).toBeNull();
      expect((mount as any).listen()).toBeNull();
      expect(createContext).toHaveBeenCalledTimes(1);
      const replacement = stream();
      callbacks = [];
      mount.setVoiceStream(replacement);
      callbacks.forEach((callback) => callback());
      expect((mount as any).listen()).not.toBeNull();
      expect(context.createMediaStreamSource).toHaveBeenCalledWith(replacement);
    });

    it('does not create audio after disposal', () => {
      mount.setVoiceStream(stream());
      mount.dispose();
      callbacks.forEach((callback) => callback());
      expect(createContext).not.toHaveBeenCalled();
    });

    it('prepares the mic film when a stream arrives before listening', () => {
      const director = mount as any;
      const load = jest.spyOn(director, 'film').mockReturnValue(null);
      mount.setVoiceStream(stream());
      expect(load).not.toHaveBeenCalled();
      callbacks.forEach((callback) => callback());
      expect(load).toHaveBeenCalledWith('mic');
      expect(director.wantedFilms().has('mic')).toBe(true);
      mount.update({ isListening: true });
      mount.update({ isListening: false });
      expect(director.wantedFilms().has('mic')).toBe(true);
      mount.setVoiceStream(null);
      expect(director.wantedFilms().has('mic')).toBe(false);
      load.mockRestore();
    });

    it('does not preload a mic film for a stream removed before idle', () => {
      const load = jest.spyOn(mount as any, 'film').mockReturnValue(null);
      mount.setVoiceStream(stream());
      mount.setVoiceStream(null);
      callbacks.forEach((callback) => callback());
      expect(load).not.toHaveBeenCalled();
      load.mockRestore();
    });
  });

  it('should bring an answer-row Ray mounted mid-state up out of his row', () => {
    expect(actOf({ ...base, state: 'searching' })).toBe('gone');
  });

  it("should keep a button's Ray in place when he mounts already searching (his film kept loaded ahead)", () => {
    // (a Button's hoverEffect="ray-investigate": the hover can ask for his search before his code is in; he never rises out of the
    // button's edge first)
    expect(
      actOf({
        ...base,
        state: 'searching',
        preload: 'searching',
        idle: 'rest',
        shouldReactToPointer: false,
      }),
    ).not.toBe('gone');
  });

  it('should keep a hidden Ray out of sight, with or without a film kept loaded ahead', () => {
    expect(actOf({ ...base, isHidden: true })).toBe('gone');
    expect(actOf({ ...base, isHidden: true, state: 'searching', preload: 'searching' })).toBe(
      'gone',
    );
  });

  // (_scale and _lookY, the private props Button's Ray hover sets)
  it("should cap his canvases' pixel ratio at 2, whatever _scale asks", () => {
    const was = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
    const ratio = (dpr: number, scale?: number): number => {
      Object.defineProperty(window, 'devicePixelRatio', { value: dpr, configurable: true });
      const root = document.createElement('div');
      document.body.append(root);
      const mount = new RayMount(root, { ...base, scale });
      const r = (mount as any).pixelRatio();
      mount.dispose();
      root.remove();
      return r;
    };
    expect(ratio(1)).toBe(1);
    expect(ratio(1, 1.5)).toBe(1.5); // (_scale: drawn finer as he's shown bigger)
    expect(ratio(2)).toBe(2);
    expect(ratio(2, 3)).toBe(2); // (was 6: 9 times the canvas memory of 2x)
    expect(ratio(3)).toBe(2);
    if (was) Object.defineProperty(window, 'devicePixelRatio', was);
    else Reflect.deleteProperty(window, 'devicePixelRatio');
  });

  it("should move a film's looks by _lookY, and put them back for a Ray without it that takes the film from the pool", () => {
    const shared = { look: [3, 4] as [number, number] }; // (a pose two keys share: moved once)
    const script: { keys: { pose?: { look?: [number, number] } }[]; lookY?: number } = {
      keys: [{ pose: { look: [1, 2] } }, { pose: shared }, { pose: shared }, {}],
    };
    const film = { host: { env: { window: { FILM: { SCRIPT: script } } } } };
    const shift = (lookY?: number): void => {
      const root = document.createElement('div');
      document.body.append(root);
      const mount = new RayMount(root, { ...base, size: 'medium', lookY });
      (mount as any).shiftLooks(film);
      mount.dispose();
      root.remove();
    };
    shift(4); // (a Button's Ray: his eyes 4 px of his box lower)
    const d = script.lookY!;
    expect(d).toBeGreaterThan(0);
    expect(script.keys[0].pose!.look![1]).toBeCloseTo(2 + d);
    expect(shared.look[1]).toBeCloseTo(4 + d);
    expect(script.keys[3].pose!.look).toEqual([0, d]);
    shift(4); // (the same again: nothing moves twice)
    expect(script.keys[0].pose!.look![1]).toBeCloseTo(2 + d);
    shift(undefined); // (a Ray with no _lookY adopts it)
    expect(script.lookY).toBe(0);
    expect(script.keys[0].pose!.look).toEqual([1, expect.closeTo(2)]);
    expect(shared.look).toEqual([3, expect.closeTo(4)]);
    expect(script.keys[3].pose!.look).toEqual([0, expect.closeTo(0)]);
  });

  it("should move a film's looks by _lookY as it loads, before its first pass is worked out", () => {
    // (a film makes its script as it starts and works out its first pass a task later: Searching played his first round without
    // his _lookY when the looks were only moved as it started)
    const root = document.createElement('div');
    document.body.append(root);
    const mount = new RayMount(root, { ...base, size: 'medium', lookY: 4 }) as any;
    const script: { keys: { pose: { look: [number, number] } }[]; lookY?: number } = {
      keys: [{ pose: { look: [1, 2] } }],
    };
    let looked: number | undefined;
    const module = {
      canvases: [],
      shared: {},
      mount: (host: any): void => {
        host.env.window.FILM = { SCRIPT: script };
        setTimeout(() => {
          looked = script.keys[0].pose.look[1]; // (its first pass, from the script as it is then)
        }, 0);
      },
    };
    const real = (global as any).MessageChannel; // (jsdom has none; nothing's said here)
    const port = (): unknown => ({ onmessage: null, postMessage: jest.fn(), close: jest.fn() });
    (global as any).MessageChannel = jest.fn(() => ({ port1: port(), port2: port() }));
    jest.useFakeTimers();
    mount.mountFilm('search', module);
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    (global as any).MessageChannel = real;
    expect(script.lookY).toBeGreaterThan(0);
    expect(looked).toBeCloseTo(2 + script.lookY!);
    mount.dispose();
    root.remove();
  });

  it("shouldn't put a film to sleep once another Ray has taken it from the pool", () => {
    // (a film that gave him back is put to sleep after his next frame; let go of before then, another Ray can take it from the pool
    // first, and that sleep would land on the other Ray's film)
    const root = document.createElement('div');
    document.body.append(root);
    const mount = new RayMount(root, base) as any;
    const host = {
      canPark: true,
      hasLens: false,
      park: jest.fn(),
      dispose: jest.fn(),
      send: jest.fn(),
      layer: document.createElement('div'),
    };
    const film = { id: 'search', host, ready: true, going: false, shownAt: 0, startTick: 0 };
    mount.films.search = film;
    mount.filmDone(film); // (it gave him back: to sleep after his next frame)
    mount.releaseFilms(); // (not wanted: let go of, parked)
    expect(host.park).toHaveBeenCalledTimes(1);
    expect(takeFilm('search')).toBe(host); // (another Ray takes it)
    host.send.mockClear();
    mount.settle(); // (this Ray's next frame)
    expect(host.send).not.toHaveBeenCalledWith({ ray: 'sleep' });
    mount.dispose();
    root.remove();
  });
});
