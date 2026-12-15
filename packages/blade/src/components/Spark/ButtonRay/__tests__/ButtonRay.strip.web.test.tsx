import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { ButtonRay } from '../ButtonRay.web';
import { ButtonRayLayer } from '../ButtonRayLayer.web';
import { BladeProvider, useTheme } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

// the strip: a canvas that draws nothing (for which scheme each was made, and what they were told)
const mockStrips = { modes: [] as string[], told: [] as string[] };
jest.mock('../rayStrip', () => ({
  ...jest.requireActual('../rayStrip'),
  makeRayStrip: (_: HTMLElement, mode: string) => {
    mockStrips.modes.push(mode);
    return {
      restart: () => mockStrips.told.push(`restart ${mode}`),
      pause: () => mockStrips.told.push(`pause ${mode}`),
      destroy: () => mockStrips.told.push(`destroy ${mode}`),
    };
  },
}));
// the RazorSense engine's code and comps: never asked for by this hover
const mockEngineLoads = jest.fn(() => Promise.resolve(jest.fn()));
jest.mock('../../RazorSenseEngine/loadFreshEngine', () => ({ loadFreshEngine: mockEngineLoads }));
// (the page has a GPU, and no hover on it was too slow)
jest.mock('../../RazorSenseEngine/gpuCheck', () => ({ whyCantAnimate: () => null }));
// Ray, as far as the strip cares: there while the hover holds him
jest.mock('../../Ray', () => ({ Ray: (): null => null }));
jest.mock('../../Ray/loadRay', () => ({ loadRay: () => Promise.resolve() }));
// the page's slots: this one's onHold, called by hand, and how many were made (one each time the layer is set up)
const mockSlots = { made: 0, onHold: null as ((isHeld: boolean) => void) | null };
jest.mock('../../useLazyLayer/hoverSlots', () => ({
  ...jest.requireActual('../../useLazyLayer/hoverSlots'),
  holdNearPointer: (_: HTMLElement, { onHold }: { onHold: (isHeld: boolean) => void }) => {
    mockSlots.made += 1;
    mockSlots.onHold = onHold;
    return { update: jest.fn(), focus: jest.fn(), remove: jest.fn() };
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
  mockStrips.modes = [];
  mockStrips.told = [];
  mockSlots.made = 0;
  mockSlots.onHold = null;
  mockEngineLoads.mockClear();
});

describe('ButtonRay: its strip', () => {
  it.each(['light' as const, 'dark' as const])(
    'loads no engine or comp as the pointer comes near, and draws the strip for its scheme (%s)',
    async (colorScheme) => {
      const button = page(<ButtonRay isEnabled variant="investigate" size="medium" />, colorScheme);
      const event = new MouseEvent('pointerenter');
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      act(() => {
        button.dispatchEvent(event);
      });
      await waitFor(() => expect(mockSlots.onHold).not.toBeNull(), { timeout: 5000 });
      act(() => mockSlots.onHold?.(true));
      expect(mockStrips.modes).toEqual([colorScheme]);
      expect(mockEngineLoads).not.toHaveBeenCalled();
    },
  );

  it('draws the new scheme at once through a live light/dark switch (nothing to download)', async () => {
    page(<ButtonRayLayer isEnabled variant="investigate" size="medium" />);
    await waitFor(() => expect(mockSlots.onHold).not.toBeNull(), { timeout: 5000 });
    act(() => mockSlots.onHold?.(true));
    expect(mockStrips.modes).toEqual(['light']);
    const slots = mockSlots.made;

    act(() => scheme.set('dark'));
    // set up again on the dark strip in the same commit: the light one's canvas let go, a new slot
    expect(mockStrips.told).toEqual(['destroy light']);
    expect(mockSlots.made).toBe(slots + 1);
    act(() => mockSlots.onHold?.(true));
    expect(mockStrips.modes).toEqual(['light', 'dark']);
  });
});
