/* eslint-disable @typescript-eslint/no-explicit-any */
// RazorSense's rippleWave: Ray's Dash film from RayLoader, held. On a stand-in director (jsdom has no canvas): what it makes, what
// it passes on, when onLoad and onError come, and that reduced motion loads nothing of the film (and nothing of small's stills, ever).
import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { RippleWave, preloadRippleWave } from '../rippleWave';
import { DASH_STILL_MEDIUM } from '../../Ray/engine/dashStillMedium';
import { DASH_STILL_REDUCED as REDUCED_MEDIUM_LIGHT } from '../../Ray/engine/dashStillReducedMediumLight';

// it draws him medium: small's stills are never its, so a page with rippleWave and no small RayLoader doesn't download them
const mockNotRipples = (): never => {
  throw new Error("rippleWave loaded small's stills");
};
jest.mock('../../Ray/engine/dashStillSmall', () => mockNotRipples());
jest.mock('../../Ray/engine/dashStillReducedSmallLight', () => mockNotRipples());
jest.mock('../../Ray/engine/dashStillReducedSmallDark', () => mockNotRipples());

const mockMounts: any[] = [];
const mockState = { canDraw: true, failImport: false, imports: 0 };
const mockDash = jest.fn(() => Promise.resolve({}));
jest.mock('../../Ray/canDraw', () => ({ canDraw: () => mockState.canDraw }));
jest.mock('../../Ray/engine', () => ({ FILMS: { dash: () => mockDash() }, TUNES: {} }));
jest.mock('../../RayLoader/RayLoaderMount', () => ({
  __esModule: true,
  // (its chunk failing to load: `import()` adopts a module that's a thenable, so this one rejects it while failImport is set)
  get then() {
    mockState.imports += 1; // (its chunk asked for)
    return mockState.failImport
      ? (_resolve: unknown, reject: (error: Error) => void) => reject(new Error('its chunk failed'))
      : undefined;
  },
  RayLoaderMount: class {
    root: HTMLElement;
    options: any;
    events: any;
    isHeld: boolean;
    update = jest.fn((options: any) => {
      this.options = { ...this.options, ...options };
    });

    dispose = jest.fn();

    constructor(root: HTMLElement, options: any, events: any, isHeld: boolean) {
      this.root = root;
      this.options = options;
      this.events = events;
      this.isHeld = isHeld;
      mockMounts.push(this);
    }
  },
}));

const realMatchMedia = window.matchMedia;
const reducedMotion = (): void => {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
  })) as any;
};

beforeEach(() => {
  mockMounts.length = 0;
  mockState.canDraw = true;
  mockState.failImport = false;
  mockState.imports = 0;
  mockDash.mockClear();
});
afterEach(() => {
  window.matchMedia = realMatchMedia;
});

const still = (container: HTMLElement): string | null =>
  container.querySelector('img')?.getAttribute('src') ?? null;

describe('RippleWave (rippleWave)', () => {
  it('shows his first frame, then hands over to a held Dash film with the theme and pause it was given (onLoad once)', async () => {
    const onLoad = jest.fn();
    const { container } = render(<RippleWave colorScheme="dark" isPaused onLoad={onLoad} />);
    expect(still(container)).toBe(DASH_STILL_MEDIUM.dark); // (from the first render)
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    const mount = mockMounts[0];
    expect(mount.isHeld).toBe(true); // (no finish, never done)
    expect(mount.options).toEqual({ size: 'medium', colorScheme: 'dark', isPaused: true });
    expect(onLoad).not.toHaveBeenCalled();
    act(() => {
      mount.events.onShown(); // (his film has drawn him)
    });
    await waitFor(() => expect(still(container)).toBeNull());
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('fills its parent, hidden from assistive tech, with his stage moved to put his held dash in the middle', async () => {
    const { container } = render(<RippleWave colorScheme="light" />);
    const box = container.firstElementChild as HTMLElement;
    expect(box.style.width).toBe('100%');
    expect(box.style.height).toBe('100%');
    expect(box.getAttribute('aria-hidden')).toBe('true');
    // (the film's floor is at 76% of its stage, his held dash's middle 16 px above it and 2.5 px right of its middle)
    const stage = box.firstElementChild as HTMLElement;
    expect(stage.style.top).toBe('calc(-26% + 16px)');
    expect(stage.style.left).toBe('-2.5px');
    expect(stage.style.height).toBe('100%');
    expect(stage.querySelector('img')).not.toBeNull(); // (his still moves with it)
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    expect(mockMounts[0].root).toBe(stage); // (his film is drawn on it)
  });

  it('passes a theme or pause change to the director it has', async () => {
    const { rerender } = render(<RippleWave colorScheme="light" />);
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    rerender(<RippleWave colorScheme="dark" />);
    expect(mockMounts[0].update).toHaveBeenLastCalledWith(
      expect.objectContaining({ colorScheme: 'dark', isPaused: false }),
    );
    rerender(<RippleWave colorScheme="dark" isPaused />);
    expect(mockMounts[0].update).toHaveBeenLastCalledWith(
      expect.objectContaining({ isPaused: true }),
    );
    expect(mockMounts).toHaveLength(1);
  });

  it('calls onError, with his still kept, when his film fails, his director fails to load, or there is no canvas', async () => {
    const filmFails = jest.fn();
    const first = render(<RippleWave colorScheme="light" onError={filmFails} />);
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    const error = new Error('film failed');
    mockMounts[0].events.onError(error);
    expect(filmFails).toHaveBeenCalledWith(error);
    expect(still(first.container)).toBe(DASH_STILL_MEDIUM.light);
    first.unmount();

    mockState.failImport = true;
    const chunkFails = jest.fn();
    const second = render(<RippleWave colorScheme="light" onError={chunkFails} />);
    await waitFor(() => expect(chunkFails).toHaveBeenCalledTimes(1));
    expect(still(second.container)).toBe(DASH_STILL_MEDIUM.light);
    second.unmount();

    mockState.failImport = false;
    mockState.canDraw = false;
    const noCanvas = jest.fn();
    const third = render(<RippleWave colorScheme="light" onError={noCanvas} />);
    expect(noCanvas).toHaveBeenCalledTimes(1);
    expect(still(third.container)).toBe(DASH_STILL_MEDIUM.light);
  });

  it('lets its director go when it unmounts', async () => {
    const { unmount } = render(<RippleWave colorScheme="light" />);
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    unmount();
    expect(mockMounts[0].dispose).toHaveBeenCalledTimes(1);
  });

  it("with reduced motion: the film's reduced-motion frame as a still (onLoad), and nothing of the film loaded", async () => {
    reducedMotion();
    const onLoad = jest.fn();
    const { container, rerender } = render(<RippleWave colorScheme="light" onLoad={onLoad} />);
    expect(still(container)).toBe(DASH_STILL_MEDIUM.light); // (his first frame, till its module is in)
    // (its stills are a dynamic import: under a loaded CI runner it can take over a second to resolve, so don't use waitFor's 1 s default)
    await waitFor(() => expect(still(container)).toBe(REDUCED_MEDIUM_LIGHT.src), {
      timeout: 5000,
    });
    expect(onLoad).toHaveBeenCalledTimes(1);
    // to dark: his first frame in dark till dark's still is in (its own module), and no second onLoad
    rerender(<RippleWave colorScheme="dark" onLoad={onLoad} />);
    expect(still(container)).toBe(DASH_STILL_MEDIUM.dark);
    const reducedDark = jest.requireActual('../../Ray/engine/dashStillReducedMediumDark');
    await waitFor(() => expect(still(container)).toBe(reducedDark.DASH_STILL_REDUCED.src), {
      timeout: 5000,
    });
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(mockState.imports).toBe(0); // (his director's chunk never asked for)
    expect(mockMounts).toHaveLength(0);
  });
});

describe("RippleWave's ignored props", () => {
  const WARNING =
    "[Blade: RazorSense]: rippleWave draws Ray's dash now (RayLoader's Dash film), not today's glass, shader and video";

  it('names the props it was given that set nothing now, in development, once as it mounts', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const glassProps = {
      preset: 'rippleWave',
      width: '100%',
      paused: false,
      zoom: 3,
      startTime: 2,
      assetsPath: '/cdn/',
      gradientMapSrc: undefined, // (not given)
    } as const;
    const { rerender } = render(<RippleWave colorScheme="light" glassProps={glassProps} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      `${WARNING}, so these props set nothing: zoom, startTime, assetsPath.`,
    );
    rerender(<RippleWave colorScheme="dark" glassProps={{ ...glassProps, panX: 0.2 }} />);
    expect(warn).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(mockMounts).toHaveLength(1)); // (and he plays as ever)
    warn.mockRestore();
  });

  it('says nothing when it was given only what it takes, or in production', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <RippleWave
        colorScheme="light"
        glassProps={{
          preset: 'rippleWave',
          width: 300,
          height: '100%',
          className: 'ripple',
          style: { borderRadius: 8 },
          paused: true,
          onLoad: jest.fn(),
          onError: jest.fn(),
        }}
      />,
    );
    expect(warn).not.toHaveBeenCalled();
    const withDev = global as typeof global & { __DEV__: boolean };
    const wasDev = withDev.__DEV__;
    withDev.__DEV__ = false;
    try {
      render(<RippleWave colorScheme="light" glassProps={{ zoom: 3, orbSize: 1 }} />);
    } finally {
      withDev.__DEV__ = wasDev;
    }
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('preloadRippleWave', () => {
  it('loads his director and his film, so he starts as it mounts', async () => {
    await expect(preloadRippleWave('dark')).resolves.toBeUndefined();
    expect(mockState.imports).toBeGreaterThan(0);
    expect(mockDash).toHaveBeenCalledTimes(1);
  });

  it('with reduced motion, loads only its still', async () => {
    reducedMotion();
    await expect(preloadRippleWave()).resolves.toBeUndefined();
    expect(mockState.imports).toBe(0);
    expect(mockDash).not.toHaveBeenCalled();
  });
});
