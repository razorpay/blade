import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { ButtonRay } from '../ButtonRay.web';
import { ButtonRayLayer } from '../ButtonRayLayer.web';
import { hoverNotes } from '../../useLazyLayer/hoverLog';
import { BladeProvider, useTheme } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

// each comp a download of its own: which were asked for, answered from the real comps unless a test holds or fails one
const mockLoads: string[] = [];
const mockHeld: Record<string, { arrive: () => Promise<void>; fail: () => Promise<void> }> = {};
const mockHolding = new Set<string>();
jest.mock('../comps', () => ({
  loadButtonRayComp: (variant: string): Promise<unknown> => {
    mockLoads.push(variant);
    const name = `buttonRay${variant[0].toUpperCase()}${variant.slice(1)}`;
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
// Ray, as far as the strip cares: there while the hover holds him
jest.mock('../../Ray', () => ({ Ray: (): null => null }));
jest.mock('../../Ray/loadRay', () => ({ loadRay: () => Promise.resolve() }));
// the engine: a stage that plays nothing
const mockStages = { made: 0 };
jest.mock('../../RazorSenseEngine', () => ({
  FreshStage: class {
    private isMounted = false;
    constructor() {
      mockStages.made += 1;
    }
    mount(): unknown {
      this.isMounted = true;
      return {
        player: { restart: jest.fn(), pause: jest.fn(), seek: jest.fn(), shapes: jest.fn() },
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
      // (nothing to settle)
    }
    setOnError(): void {
      // (nothing fails)
    }
  },
  loadFreshEngine: () => Promise.resolve(jest.fn()),
  measureScreen: jest.fn(),
  whyCantAnimate: () => null,
}));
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

const scheme: { set: (colorScheme: 'light' | 'dark') => void } = { set: () => undefined };
const SchemeSwitch = (): null => {
  scheme.set = useTheme().setColorScheme;
  return null;
};
const page = (child: React.ReactElement, colorScheme: 'light' | 'dark' = 'light'): HTMLElement => {
  const { getByRole } = render(
    <BladeProvider themeTokens={bladeTheme} colorScheme={colorScheme}>
      <SchemeSwitch />
      <button type="button">
        {child}
        Investigate
      </button>
    </BladeProvider>,
  );
  // (jsdom has no layout: a button that grows as its padding does, so Ray can widen it)
  const button = getByRole('button');
  Object.defineProperty(button, 'offsetWidth', {
    get: () => 100 + (parseFloat(button.style.paddingRight) || 0),
  });
  return button;
};

beforeEach(() => {
  mockLoads.length = 0;
  mockHolding.clear();
  mockSlots.made = 0;
  mockSlots.removed = 0;
  mockSlots.onHold = null;
  mockStages.made = 0;
  mockLetGo.length = 0;
});

describe('ButtonRay: one comp a button', () => {
  it.each(['light' as const, 'dark' as const])(
    'downloads only the strip comp it draws as the pointer comes near (%s)',
    async (colorScheme) => {
      const button = page(<ButtonRay isEnabled variant="investigate" size="medium" />, colorScheme);
      // (nothing at mount)
      await act(
        () => new Promise<void>((resolve) => setTimeout(resolve, 30)),
      );
      expect(mockLoads).toEqual([]);
      const event = new MouseEvent('pointerenter');
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      act(() => {
        button.dispatchEvent(event);
      });
      // the approach's download and the layer's own ask: the same comp, and no other
      await waitFor(() => expect(mockSlots.onHold).not.toBeNull());
      expect(new Set(mockLoads)).toEqual(new Set([colorScheme]));
    },
  );

  it('keeps drawing the comp it has through a live light/dark switch till the new one is in, then takes it', async () => {
    page(<ButtonRayLayer isEnabled variant="investigate" size="medium" />);
    await waitFor(() => expect(mockSlots.onHold).not.toBeNull());
    expect(mockLoads).toEqual(['light']);
    act(() => mockSlots.onHold?.(true));
    expect(mockStages.made).toBe(1);
    const madeBefore = mockSlots.made;

    mockHolding.add('dark');
    act(() => scheme.set('dark'));
    expect(mockLoads).toEqual(['light', 'dark']);
    // while it downloads, the light comp stays drawn (the theme's new text colour set up on it, its stage kept for it)
    await act(
      () => new Promise<void>((resolve) => setTimeout(resolve, 30)),
    );
    expect(mockLetGo.every(Boolean)).toBe(true);
    const slotsWhileWaiting = mockSlots.made;

    await act(() => mockHeld.dark.arrive());
    // then set up on the dark one: a new slot, the last one's stage kept for the next button
    await waitFor(() => expect(mockSlots.made).toBe(slotsWhileWaiting + 1));
    expect(mockSlots.made).toBeGreaterThan(madeBefore);
    expect(mockLetGo.every(Boolean)).toBe(true);
    expect(mockLoads).toEqual(['light', 'dark']);
  });

  it("frees its stage when the new comp can't download, and the button keeps its own hover", async () => {
    page(<ButtonRayLayer isEnabled variant="investigate" size="medium" />);
    await waitFor(() => expect(mockSlots.onHold).not.toBeNull());
    act(() => mockSlots.onHold?.(true));
    expect(mockStages.made).toBe(1);

    mockHolding.add('dark');
    act(() => scheme.set('dark'));
    // (the light comp set up again for the theme's new text colour while the dark one downloads)
    await act(
      () => new Promise<void>((resolve) => setTimeout(resolve, 30)),
    );
    const slots = mockSlots.made;
    act(() => mockSlots.onHold?.(true));
    mockLetGo.length = 0;

    await act(() => mockHeld.dark.fail());
    await waitFor(() => expect(mockLetGo).toEqual([false]));
    // nothing set up again
    expect(mockSlots.made).toBe(slots);
    expect(hoverNotes[hoverNotes.length - 1]).toMatchObject({
      hover: 'ray',
      what: 'off: its dark comp failed to load (Failed to fetch dynamically imported module)',
    });
  });
});
