import React from 'react';
import { act, waitFor } from '@testing-library/react';
import { ButtonRayLayer } from '../ButtonRayLayer.web';
import renderWithTheme from '~utils/testing/renderWithTheme.web';

// Ray, as far as the slot cares: mounted while the hover holds him, and his GPU context let go as he unmounts
const mockRayGone = jest.fn();
jest.mock('../../Ray', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
  const { createElement, useEffect } = require('react') as typeof React;
  return {
    Ray: (): React.ReactElement => {
      useEffect(() => () => mockRayGone(), []);
      return createElement('i', { 'data-testid': 'ray' });
    },
  };
});
jest.mock('../../Ray/loadRay', () => ({ loadRay: () => Promise.resolve() }));
// the strip: a canvas that draws nothing (how many were made, for which scheme, what they were told; none where there's no 2D
// canvas)
const mockStrips = { made: 0, cantDraw: false, modes: [] as string[], told: [] as string[] };
jest.mock('../rayStrip', () => ({
  ...jest.requireActual('../rayStrip'),
  makeRayStrip: (_: HTMLElement, mode: string) => {
    mockStrips.made += 1;
    mockStrips.modes.push(mode);
    if (mockStrips.cantDraw) return null;
    return {
      restart: () => mockStrips.told.push('restart'),
      pause: () => mockStrips.told.push('pause'),
      destroy: () => mockStrips.told.push('destroy'),
    };
  },
}));
// (the page has a GPU, and no hover on it was too slow)
jest.mock('../../RazorSenseEngine/gpuCheck', () => ({ whyCantAnimate: () => null }));
// the page's slots: this one's onHold, called by hand
const mockOnHold: { current: ((isHeld: boolean) => void) | null } = { current: null };
jest.mock('../../useLazyLayer/hoverSlots', () => ({
  ...jest.requireActual('../../useLazyLayer/hoverSlots'),
  holdNearPointer: (_: HTMLElement, { onHold }: { onHold: (isHeld: boolean) => void }) => {
    mockOnHold.current = onHold;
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
    // a device that can hover (jsdom has no matchMedia: there, nothing loads); no reduced motion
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
      disconnect(): void {
        // (nothing to stop)
      }
    },
    ResizeObserver: class {
      observe(): void {
        // (sizes don't change here)
      }
      disconnect(): void {
        // (nothing to stop)
      }
    },
  });
});
afterAll(() => Object.assign(window, saved));

/** the layer on a button (jsdom has no layout: a button that grows as its padding does, so Ray can widen it) */
const renderLayer = (
  style?: React.CSSProperties,
): ReturnType<typeof renderWithTheme> & { button: HTMLElement } => {
  const rendered = renderWithTheme(
    <button type="button" style={style}>
      <ButtonRayLayer isEnabled variant="investigate" size="medium" />
      Investigate
    </button>,
  );
  const button = rendered.getAllByRole('button').pop() as HTMLElement;
  Object.defineProperty(button, 'offsetWidth', {
    get: () => 100 + (parseFloat(button.style.paddingRight) || 0),
  });
  return { ...rendered, button };
};
const pointer = (button: HTMLElement, type: string): void =>
  act(() => {
    button.dispatchEvent(new MouseEvent(type, { clientX: 10, clientY: 10 }));
  });

beforeEach(() => {
  mockRayGone.mockClear();
  mockStrips.made = 0;
  mockStrips.cantDraw = false;
  mockStrips.modes = [];
  mockStrips.told = [];
  mockOnHold.current = null;
});

describe('ButtonRayLayer', () => {
  it('lets Ray (and his GPU context) go in the same task as its slot, before the slot holds another button', async () => {
    const { queryByTestId } = renderLayer();
    // (under load, three Jest runs at once, the layer's setup took over the default second)
    await waitFor(() => expect(mockOnHold.current).not.toBeNull(), { timeout: 5000 });
    act(() => mockOnHold.current?.(true));
    await waitFor(() => expect(queryByTestId('ray')).not.toBeNull(), { timeout: 5000 });
    // (the strip's canvas made as the pointer nears, for the page's scheme)
    expect(mockStrips.modes).toEqual(['light']);

    act(() => {
      mockOnHold.current?.(false);
      // (still inside the slot's own call: React hasn't had a turn of its own yet)
      expect(mockRayGone).toHaveBeenCalledTimes(1);
    });
    expect(queryByTestId('ray')).toBeNull();
    // and the strip's canvas with him
    expect(mockStrips.told).toEqual(['destroy']);
  });

  it('plays the strip from its start on each hover, and stops its clock once the hover has faded', async () => {
    const { button } = renderLayer();
    await waitFor(() => expect(mockOnHold.current).not.toBeNull(), { timeout: 5000 });
    act(() => mockOnHold.current?.(true));
    pointer(button, 'pointerenter');
    expect(mockStrips.told).toEqual(['restart']);
    pointer(button, 'pointerleave');
    // (its fade, .45 s, then its clock stops)
    await act(
      () => new Promise<void>((resolve) => setTimeout(resolve, 520)),
    );
    expect(mockStrips.told).toEqual(['restart', 'pause']);
    pointer(button, 'pointerenter');
    expect(mockStrips.told).toEqual(['restart', 'pause', 'restart']);
    // (one canvas for all of it)
    expect(mockStrips.made).toBe(1);
  });

  it("makes no second strip where there's no 2D canvas (it gives up: the button keeps its own hover)", async () => {
    mockStrips.cantDraw = true;
    const { button } = renderLayer();
    await waitFor(() => expect(mockOnHold.current).not.toBeNull(), { timeout: 5000 });
    // held: no canvas to draw on, and the hover gives up
    act(() => mockOnHold.current?.(true));
    expect(mockStrips.made).toBe(1);
    // the pointer comes on before the give-up has let it go: no second try
    pointer(button, 'pointerenter');
    expect(mockStrips.made).toBe(1);
  });

  it('keeps the button on its own hover right to left (laid out left to right), said once in development', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const { button, queryByTestId } = renderLayer({ direction: 'rtl' });
      await waitFor(() => expect(mockOnHold.current).not.toBeNull(), { timeout: 5000 });
      // held (the pointer near): nothing made for a hover that can't play here
      act(() => mockOnHold.current?.(true));
      expect(mockStrips.made).toBe(0);
      expect(queryByTestId('ray')).toBeNull();
      // and hovered, twice: it doesn't widen, and it's said once
      ['pointerenter', 'pointerleave', 'pointerenter'].forEach((type) => pointer(button, type));
      expect(button.style.paddingRight).toBe('');
      expect(mockStrips.made).toBe(0);
      expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
        "[Blade: Button]: hoverEffect: Ray's hover is laid out left to right, so in a right-to-left layout this button keeps its own hover.",
      ]);
    } finally {
      warn.mockRestore();
    }
  });
});
