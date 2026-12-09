/* eslint-disable @typescript-eslint/no-explicit-any */
// onComplete is for the page being ready: never while it's still loading, whatever happens to his film or his director's chunk. On a
// stand-in director, as if he could be drawn.
import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { RayLoader } from '../RayLoader';
import { DASH_STILL_MEDIUM } from '../../Ray/engine/dashStillMedium';
import { DASH_STILL_SMALL } from '../../Ray/engine/dashStillSmall';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

const mockMounts: any[] = [];
// reduced motion's stills, a module per size and scheme: each noted as it's loaded (so read here with requireActual, not imported)
const mockStills: string[] = [];
const mockStill = (name: string): unknown => {
  mockStills.push(name);
  return jest.requireActual(`../../Ray/engine/dashStillReduced${name}`);
};
const reducedSrc = (name: string): string =>
  jest.requireActual(`../../Ray/engine/dashStillReduced${name}`).DASH_STILL_REDUCED.src;
jest.mock('../../Ray/engine/dashStillReducedMediumLight', () => mockStill('MediumLight'));
jest.mock('../../Ray/engine/dashStillReducedMediumDark', () => mockStill('MediumDark'));
jest.mock('../../Ray/engine/dashStillReducedSmallLight', () => mockStill('SmallLight'));
jest.mock('../../Ray/engine/dashStillReducedSmallDark', () => mockStill('SmallDark'));
const mockState = { failToStart: false, failImport: false, pendingImport: false, imports: 0 };
jest.mock('../../Ray/canDraw', () => ({ canDraw: () => true }));
jest.mock('../RayLoaderMount', () => ({
  __esModule: true,
  // (its chunk failing to load: `import()` adopts a module that's a thenable, so this one rejects it while failImport is set)
  get then() {
    mockState.imports += 1; // (its chunk asked for)
    if (mockState.pendingImport) return () => undefined; // (a download that never comes)
    return mockState.failImport
      ? (_resolve: unknown, reject: (error: Error) => void) => reject(new Error('its chunk failed'))
      : undefined;
  },
  RayLoaderMount: class {
    onDone: () => void;
    onShown: () => void;
    finish = jest.fn();
    update = jest.fn();
    dispose = jest.fn();

    constructor(
      _root: HTMLElement,
      _options: unknown,
      events: { onDone: () => void; onShown: () => void },
    ) {
      if (mockState.failToStart) throw new Error('its chunk failed');
      this.onDone = events.onDone;
      this.onShown = events.onShown;
      mockMounts.push(this);
    }
  },
}));

const ui = (isLoading: boolean, onComplete: () => void): React.ReactElement => (
  <BladeProvider themeTokens={bladeTheme} colorScheme="light">
    <RayLoader testID="loader" isLoading={isLoading} onComplete={onComplete} />
  </BladeProvider>
);

beforeEach(() => {
  mockMounts.length = 0;
  mockState.failToStart = false;
  mockState.failImport = false;
  mockState.pendingImport = false;
  mockState.imports = 0;
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('<RayLoader /> onComplete', () => {
  it('waits for loading to end when his film gives up (slow to load, or failed) while the page loads', async () => {
    const onComplete = jest.fn();
    const { rerender, getByRole } = render(ui(true, onComplete));
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    mockMounts[0].onDone(); // (START_WAIT_MS, or its film's chunk failing: he's gone)
    expect(onComplete).not.toHaveBeenCalled();
    expect(getByRole('progressbar')).toBeInTheDocument(); // (still loading, as far as anyone's told)
    rerender(ui(false, onComplete));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(mockMounts[0].finish).not.toHaveBeenCalled(); // (nothing to finish)
  });

  it('waits for loading to end when his director fails to start', async () => {
    mockState.failToStart = true;
    const onComplete = jest.fn();
    const { rerender } = render(ui(true, onComplete));
    await waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(onComplete).not.toHaveBeenCalled();
    rerender(ui(false, onComplete));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('is called once his finish is over, not before', async () => {
    const onComplete = jest.fn();
    const { rerender } = render(ui(true, onComplete));
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    rerender(ui(false, onComplete));
    expect(mockMounts[0].finish).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
    mockMounts[0].onDone();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('shows his still from the first render till his film has drawn him, so the box is never empty', async () => {
    const { rerender, container } = render(ui(true, jest.fn()));
    const still = (): HTMLImageElement | null => container.querySelector('img');
    expect(still()?.getAttribute('src')).toMatch(/^data:image\/webp;base64,/); // (at once, before anything has loaded)
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    expect(still()).not.toBeNull(); // (his film still loading)
    act(() => {
      mockMounts[0].onShown();
    });
    expect(still()).toBeNull();
    rerender(ui(false, jest.fn()));
    expect(still()).toBeNull();
  });

  it('keeps his still while loading when his film gives up, and lets it go once the page is ready', async () => {
    const { rerender, container } = render(ui(true, jest.fn()));
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    act(() => {
      mockMounts[0].onDone(); // (his film never came: the still is the loader)
    });
    expect(container.querySelector('img')).not.toBeNull();
    rerender(ui(false, jest.fn()));
    expect(container.querySelector('img')).toBeNull();
  });

  it('renders nothing once done (its box goes), and lets go of his director', async () => {
    const onComplete = jest.fn();
    const { rerender, container, queryByRole } = render(ui(true, onComplete));
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    expect(queryByRole('progressbar')).toBeInTheDocument();
    rerender(ui(false, onComplete));
    act(() => {
      mockMounts[0].onDone(); // (he's through the floor)
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(queryByRole('progressbar')).not.toBeInTheDocument();
    expect(container.querySelector('[data-blade-component="ray-loader"]')).toBeNull(); // (no box left: no gap)
    expect(mockMounts[0].dispose).toHaveBeenCalled();
  });

  it('is called at once when loading ends before his director has loaded, never waiting on that download', () => {
    mockState.pendingImport = true;
    const onComplete = jest.fn();
    const { rerender, queryByRole } = render(ui(true, onComplete));
    rerender(ui(false, onComplete));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(queryByRole('progressbar')).not.toBeInTheDocument(); // (done: nothing rendered)
    expect(mockMounts).toHaveLength(0);
  });

  it('is called once, at once, when the page is ready before his director has loaded, and never again after it fails', async () => {
    // the page ready while his director still loads (onComplete straight away: no finish to wait for), the loader gone, then the
    // director's chunk fails to load: nothing more is called
    mockState.failImport = true;
    const onComplete = jest.fn();
    const { unmount } = render(ui(false, onComplete));
    expect(onComplete).toHaveBeenCalledTimes(1);
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mockMounts).toHaveLength(0);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('<RayLoader /> with reduced motion', () => {
  const realMatchMedia = window.matchMedia;
  beforeEach(() => {
    // (it matches only the reduced-motion query: the provider's breakpoints listen to their own)
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as any;
  });
  afterEach(() => {
    window.matchMedia = realMatchMedia;
  });

  it("shows his film's reduced-motion frame as a still, with no director, engine or film loaded, and completes as the page is ready", async () => {
    const onComplete = jest.fn();
    const { rerender, getByTestId } = render(ui(true, onComplete));
    const still = (): HTMLImageElement => getByTestId('loader').querySelector('img')!;
    expect(still().getAttribute('src')).toBe(DASH_STILL_MEDIUM.light); // (his first frame, till its module is in)
    // (its module is a dynamic import: under a loaded CI runner it can take over a second to resolve, so don't use waitFor's 1 s default)
    await waitFor(() => expect(still().getAttribute('src')).toBe(reducedSrc('MediumLight')), {
      timeout: 5000,
    });
    expect(mockState.imports).toBe(0); // (his director's chunk never asked for)
    expect(mockMounts).toHaveLength(0);
    rerender(ui(false, onComplete));
    expect(onComplete).toHaveBeenCalledTimes(1); // (at once: no finish to play)
  });

  it("downloads only the still he shows, his size's in his scheme", async () => {
    const before = mockStills.length; // (a module loaded once stays loaded: what this test's loaders asked for)
    // (a provider's colorScheme is where it starts: a new one for dark)
    const small = (colorScheme: 'light' | 'dark'): React.ReactElement => (
      <BladeProvider key={colorScheme} themeTokens={bladeTheme} colorScheme={colorScheme}>
        <RayLoader testID="loader" size="small" />
      </BladeProvider>
    );
    const { rerender, getByTestId } = render(small('light'));
    const still = (): string | null =>
      getByTestId('loader').querySelector('img')!.getAttribute('src');
    expect(still()).toBe(DASH_STILL_SMALL.light);
    await waitFor(() => expect(still()).toBe(reducedSrc('SmallLight')), { timeout: 5000 });
    expect(mockStills.slice(before)).toEqual(['SmallLight']);
    rerender(small('dark'));
    expect(still()).toBe(DASH_STILL_SMALL.dark);
    await waitFor(() => expect(still()).toBe(reducedSrc('SmallDark')), { timeout: 5000 });
    expect(mockStills.slice(before)).toEqual(['SmallLight', 'SmallDark']);
  });
});
