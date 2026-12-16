import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { ButtonRazorSense } from '../ButtonRazorSense.web';
import { ButtonRazorSenseLayer } from '../ButtonRazorSenseLayer.web';
import { hoverNotes } from '../../useLazyLayer/hoverLog';
import { BladeProvider, useTheme } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

// each comp a download of its own: which were asked for, answered from the real comps unless a test holds or fails one
const mockLoads: string[] = [];
const mockHeld: Record<string, { arrive: () => Promise<void>; fail: () => Promise<void> }> = {};
const mockHolding = new Set<string>();
jest.mock('../comps', () => ({
  loadButtonSenseComp: (variant: string): Promise<unknown> => {
    mockLoads.push(variant);
    const name = `buttonSense${variant[0].toUpperCase()}${variant.slice(1)}`;
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const doc = (require(`../comps/${name}`) as Record<string, unknown>)[name];
    if (!mockHolding.has(variant)) return Promise.resolve(doc);
    return new Promise((resolve, reject) => {
      mockHeld[variant] = {
        arrive: () => {
          resolve(doc);
          return Promise.resolve();
        },
        fail: () => {
          reject(new Error('Failed to fetch dynamically imported module'));
          return Promise.resolve();
        },
      };
    });
  },
}));
// the engine: a stage that plays nothing (how many were made, and how many first frames were drawn)
const mockStages = { made: 0, settled: 0 };
jest.mock('../../RazorSenseEngine', () => ({
  FreshStage: class {
    private isMounted = false;
    constructor() {
      mockStages.made += 1;
    }
    mount(): unknown {
      this.isMounted = true;
      return {
        player: {
          restart: jest.fn(),
          pause: jest.fn(),
          seek: jest.fn(),
          shapes: jest.fn(),
          holdLoop: jest.fn(),
        },
      };
    }
    setPaused(): void {
      // (nothing plays)
    }
    destroy(): void {
      // (nothing made)
    }
    hasDrawn(): boolean {
      return true;
    }
    hasEngine(): boolean {
      return this.isMounted;
    }
    settle(): void {
      mockStages.settled += 1;
    }
    setOnError(): void {
      // (nothing fails)
    }
  },
  loadFreshEngine: () => Promise.resolve(jest.fn()),
  measureScreen: jest.fn(),
}));
// (the page has a GPU, and no hover on it was too slow)
jest.mock('../../RazorSenseEngine/gpuCheck', () => ({ whyCantAnimate: () => null }));
jest.mock('../../RazorSenseEngine/loadFreshEngine', () => ({
  loadFreshEngine: () => Promise.resolve(jest.fn()),
}));
// how each stage was let go: kept for the next button (true), or freed (false)
const mockLetGo: boolean[] = [];
jest.mock('../../useLazyLayer/stagePool', () => {
  const actual = jest.requireActual('../../useLazyLayer/stagePool');
  return {
    ...actual,
    letGoOfStage: (pooled: unknown, isReusable = true): void => {
      mockLetGo.push(isReusable);
      actual.letGoOfStage(pooled, isReusable);
    },
  };
});
// the page's slots: this one's onHold, called by hand, and whether its slot was given up (the layer set up anew, or let go)
const mockSlots = { made: 0, removed: 0, onHold: null as ((isHeld: boolean) => void) | null };
jest.mock('../../useLazyLayer/hoverSlots', () => ({
  ...jest.requireActual('../../useLazyLayer/hoverSlots'),
  holdNearPointer: (_: HTMLElement, { onHold }: { onHold: (isHeld: boolean) => void }) => {
    mockSlots.made += 1;
    mockSlots.onHold = onHold;
    return {
      update: jest.fn(),
      focus: jest.fn(),
      remove: () => {
        mockSlots.removed += 1;
      },
    };
  },
}));

const saved = {
  matchMedia: window.matchMedia,
  IntersectionObserver: window.IntersectionObserver,
  ResizeObserver: window.ResizeObserver,
};
beforeAll(() => {
  Object.assign(window, {
    // a device that can hover; no reduced motion
    matchMedia: (query: string) => ({
      matches: query.includes('any-hover: hover'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
    IntersectionObserver: class {
      private callback: (entries: { isIntersecting: boolean }[]) => void;
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        this.callback = callback;
      }
      observe(): void {
        this.callback([{ isIntersecting: true }]);
      }
      unobserve(): void {
        // (nothing to stop)
      }
      disconnect(): void {
        // (nothing to stop)
      }
    },
    ResizeObserver: class {
      observe(): void {
        // (sizes don't change here)
      }
      unobserve(): void {
        // (nothing to stop)
      }
      disconnect(): void {
        // (nothing to stop)
      }
    },
  });
});
afterAll(() => Object.assign(window, saved));

/** buttons this size (jsdom has no layout): 96 x 36 is a wide one, 36 x 36 a square one */
const sized = (width: number, height: number): void => {
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(width);
  jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(height);
};
const scheme: { set: (colorScheme: 'light' | 'dark') => void } = { set: () => undefined };
const SchemeSwitch = (): null => {
  scheme.set = useTheme().setColorScheme;
  return null;
};
const page = (
  child: React.ReactElement,
  colorScheme: 'light' | 'dark' = 'light',
): ReturnType<typeof render> =>
  render(
    <BladeProvider themeTokens={bladeTheme} colorScheme={colorScheme}>
      <SchemeSwitch />
      <button type="button">
        {child}
        Ask Ray
      </button>
    </BladeProvider>,
  );
const pointerOnto = (button: HTMLElement): void => {
  const event = new MouseEvent('pointerenter');
  Object.defineProperty(event, 'pointerType', { value: 'mouse' });
  act(() => {
    button.dispatchEvent(event);
  });
};

beforeEach(() => {
  mockLoads.length = 0;
  mockHolding.clear();
  mockSlots.made = 0;
  mockSlots.removed = 0;
  mockSlots.onHold = null;
  mockStages.made = 0;
  mockStages.settled = 0;
  mockLetGo.length = 0;
});
afterEach(() => jest.restoreAllMocks());

describe('ButtonRazorSense: one comp a button', () => {
  it.each([
    ['a wide button, light', 96, 36, 'light' as const, 'light'],
    ['a wide button, dark', 96, 36, 'dark' as const, 'dark'],
    ['a square button, light', 36, 36, 'light' as const, 'squareLight'],
    ['a square button, dark', 36, 36, 'dark' as const, 'squareDark'],
  ])(
    'downloads only the comp it draws as the pointer comes near (%s)',
    async (_, width, height, colorScheme, variant) => {
      sized(width, height);
      const { getByRole } = page(<ButtonRazorSense isEnabled />, colorScheme);
      // (nothing at mount)
      await act(
        () => new Promise<void>((resolve) => setTimeout(resolve, 30)),
      );
      expect(mockLoads).toEqual([]);
      pointerOnto(getByRole('button'));
      // the approach's download and the layer's own ask: the same comp, and no other
      await waitFor(() => expect(mockSlots.onHold).not.toBeNull());
      expect(new Set(mockLoads)).toEqual(new Set([variant]));
    },
  );

  it('keeps drawing the comp it has through a live light/dark switch till the new one is in, then takes it', async () => {
    sized(96, 36);
    page(<ButtonRazorSenseLayer isEnabled />);
    await waitFor(() => expect(mockSlots.onHold).not.toBeNull());
    expect(mockLoads).toEqual(['light']);
    // held (the pointer near): its stage made
    act(() => mockSlots.onHold?.(true));
    expect(mockStages.made).toBe(1);

    mockHolding.add('dark');
    act(() => scheme.set('dark'));
    expect(mockLoads).toEqual(['light', 'dark']);
    // while it downloads, nothing is let go: the light comp's stage and slot stay
    await act(
      () => new Promise<void>((resolve) => setTimeout(resolve, 30)),
    );
    expect(mockSlots.removed).toBe(0);
    expect(mockLetGo).toEqual([]);

    await act(() => mockHeld.dark.arrive());
    // the light one let go (its stage kept for the next light button a moment), and the layer set up on the dark one
    await waitFor(() => expect(mockSlots.made).toBe(2));
    expect(mockSlots.removed).toBe(1);
    expect(mockLetGo).toEqual([true]);
    expect(mockLoads).toEqual(['light', 'dark']);
  });

  it('draws its first frame in a task after the one its stage is made in, and none for a stage let go first', async () => {
    sized(96, 36);
    page(<ButtonRazorSenseLayer isEnabled />);
    await waitFor(() => expect(mockSlots.onHold).not.toBeNull());
    const nextTask = (): Promise<void> =>
      act(
        () => new Promise<void>((resolve) => setTimeout(resolve, 0)),
      );
    // held: its stage made now, its first frame drawn in the next task (the two in one were a long task at the hover's start)
    act(() => mockSlots.onHold?.(true));
    expect(mockStages.made).toBe(1);
    expect(mockStages.settled).toBe(0);
    await nextTask();
    expect(mockStages.settled).toBe(1);

    // let go before that task: nothing drawn on the stage it no longer has
    act(() => mockSlots.onHold?.(false));
    act(() => mockSlots.onHold?.(true));
    act(() => mockSlots.onHold?.(false));
    await nextTask();
    expect(mockStages.settled).toBe(1);
  });

  it("frees its stage when the new comp can't download, and the button keeps its own hover", async () => {
    sized(96, 36);
    page(<ButtonRazorSenseLayer isEnabled />);
    await waitFor(() => expect(mockSlots.onHold).not.toBeNull());
    act(() => mockSlots.onHold?.(true));
    expect(mockStages.made).toBe(1);

    mockHolding.add('dark');
    act(() => scheme.set('dark'));
    await act(() => mockHeld.dark.fail());
    await waitFor(() => expect(mockSlots.removed).toBe(1));
    // freed, not kept for the next button; and nothing set up again
    expect(mockLetGo).toEqual([false]);
    expect(mockSlots.made).toBe(1);
    expect(hoverNotes[hoverNotes.length - 1]).toMatchObject({
      hover: 'razorsense',
      what: 'off: its dark comp failed to load (Failed to fetch dynamically imported module)',
    });
  });
});
