import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { useHoverComp } from '../useHoverComp';
import type { HoverComp } from '../useHoverComp';
import { hoverNotes } from '../hoverLog';
import type { FreshDoc } from '../../RazorSenseEngine/types';

type Variant = 'light' | 'dark';
const docOf = (name: string): FreshDoc => (({ name } as unknown) as FreshDoc);

/** a download the test answers: each variant's comp comes (or fails) when it says so */
const downloads = (): {
  load: jest.Mock<Promise<FreshDoc>, [Variant]>;
  arrive: (variant: Variant) => Promise<void>;
  fail: (variant: Variant) => Promise<void>;
} => {
  const waiting: Partial<
    Record<Variant, { resolve: (doc: FreshDoc) => void; reject: (error: Error) => void }>
  > = {};
  const load = jest.fn(
    (variant: Variant) =>
      new Promise<FreshDoc>((resolve, reject) => {
        waiting[variant] = { resolve, reject };
      }),
  );
  return {
    load,
    arrive: (variant) => {
      waiting[variant]?.resolve(docOf(variant));
      return Promise.resolve();
    },
    fail: (variant) => {
      waiting[variant]?.reject(new Error('Failed to fetch dynamically imported module'));
      return Promise.resolve();
    },
  };
};

const seen: { current: HoverComp<Variant> | null } = { current: null };
const Host = ({
  load,
  variant,
}: {
  load: (variant: Variant) => Promise<FreshDoc>;
  variant: Variant | null;
}): null => {
  seen.current = useHoverComp(load, variant, 'ray');
  return null;
};

describe('useHoverComp', () => {
  it('downloads only the comp asked for, and nothing while none is', async () => {
    const { load, arrive } = downloads();
    const { rerender } = render(<Host load={load} variant={null} />);
    expect(load).not.toHaveBeenCalled();
    expect(seen.current).toEqual({ drawn: null, hasFailed: false });
    rerender(<Host load={load} variant="light" />);
    expect(load.mock.calls).toEqual([['light']]);
    await act(() => arrive('light'));
    expect(seen.current?.drawn).toEqual({ variant: 'light', doc: docOf('light') });
  });

  it('keeps the comp it has till a new one (a live light/dark switch) is in', async () => {
    const { load, arrive } = downloads();
    const { rerender } = render(<Host load={load} variant="light" />);
    await act(() => arrive('light'));
    const light = seen.current?.drawn;
    rerender(<Host load={load} variant="dark" />);
    expect(load.mock.calls).toEqual([['light'], ['dark']]);
    // (still the light one, drawn, while the dark one downloads)
    expect(seen.current?.drawn).toBe(light);
    await act(() => arrive('dark'));
    expect(seen.current?.drawn).toEqual({ variant: 'dark', doc: docOf('dark') });
  });

  it('keeps the very same comp when switched back before the other came in (the layer is not set up again)', async () => {
    const lightDoc = docOf('light');
    const load = jest.fn((variant: Variant) =>
      variant === 'light' ? Promise.resolve(lightDoc) : new Promise<FreshDoc>(() => undefined),
    );
    const { rerender } = render(<Host load={load} variant="light" />);
    await waitFor(() => expect(seen.current?.drawn?.doc).toBe(lightDoc));
    const drawn = seen.current?.drawn;
    rerender(<Host load={load} variant="dark" />);
    rerender(<Host load={load} variant="light" />);
    await act(() => Promise.resolve());
    expect(seen.current?.drawn).toBe(drawn);
  });

  it('drops a comp asked for before a newer one, if it comes in after', async () => {
    const { load, arrive } = downloads();
    const { rerender } = render(<Host load={load} variant="light" />);
    rerender(<Host load={load} variant="dark" />);
    await act(() => arrive('dark'));
    await act(() => arrive('light'));
    expect(seen.current?.drawn?.variant).toBe('dark');
  });

  it("says so when a comp can't download, and draws none (the layer frees its stage)", async () => {
    const { load, arrive, fail } = downloads();
    const { rerender } = render(<Host load={load} variant="light" />);
    await act(() => arrive('light'));
    rerender(<Host load={load} variant="dark" />);
    await act(() => fail('dark'));
    expect(seen.current).toEqual({ drawn: null, hasFailed: true });
    expect(hoverNotes[hoverNotes.length - 1]).toMatchObject({
      hover: 'ray',
      what: 'off: its dark comp failed to load (Failed to fetch dynamically imported module)',
    });
  });
});
