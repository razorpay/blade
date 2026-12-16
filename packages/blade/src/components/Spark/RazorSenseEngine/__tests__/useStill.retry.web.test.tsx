import { act, renderHook } from '@testing-library/react';
import { useStill, useStillFail } from '../useStill';
import { CHUNK_RETRY_MS } from '../chunkRetry';

// A still whose chunk fails to load (offline, a deploy that removed the old chunks) is asked for again a while later, as the states'
// chunks are, and a component whose still is all it can show says so through onError, once (the PR review: it was dropped, so it
// showed nothing and said nothing).

/** enough microtask turns for a load's promise to settle */
const settle = async (): Promise<void> => {
  await act(async () => {
    await Array.from({ length: 5 }).reduce<Promise<void>>(
      (turn) => turn.then(() => undefined),
      Promise.resolve(),
    );
  });
};

describe('useStill: a still that fails to load', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('says so through onFail, and is asked for again a while later: shown once it loads', async () => {
    const load = jest
      .fn<Promise<string>, ['light' | 'dark']>()
      .mockRejectedValueOnce(new Error('chunk failed'))
      .mockResolvedValue('still:light');
    const onFail = jest.fn();
    const { result } = renderHook(() => useStill(true, 'light', load, onFail));
    await settle();
    expect(result.current).toBeNull();
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(onFail.mock.calls[0][0]).toBeInstanceOf(Error);
    // (not asked again at once: a removed chunk would 404 over and over)
    expect(load).toHaveBeenCalledTimes(1);
    act(() => {
      jest.advanceTimersByTime(CHUNK_RETRY_MS);
    });
    await settle();
    expect(load).toHaveBeenCalledTimes(2);
    expect(result.current).toBe('still:light');
  });

  it('not needed any more by then: not asked for again', async () => {
    const load = jest
      .fn<Promise<string>, ['light' | 'dark']>()
      .mockRejectedValue(new Error('chunk failed'));
    const { rerender } = renderHook(({ isNeeded }) => useStill(isNeeded, 'light', load), {
      initialProps: { isNeeded: true },
    });
    await settle();
    rerender({ isNeeded: false });
    act(() => {
      jest.advanceTimersByTime(CHUNK_RETRY_MS * 2);
    });
    await settle();
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('useStillFail', () => {
  it('its still all it can show: onError, once, however many fail', () => {
    const onError = jest.fn();
    const { result } = renderHook(() => useStillFail(true, onError));
    result.current(new Error('one'));
    result.current(new Error('two'));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0].message).toBe('one');
  });

  it('where its engine has already said why it can’t animate: nothing more', () => {
    const onError = jest.fn();
    const { result } = renderHook(() => useStillFail(false, onError));
    result.current(new Error('one'));
    expect(onError).not.toHaveBeenCalled();
  });
});
