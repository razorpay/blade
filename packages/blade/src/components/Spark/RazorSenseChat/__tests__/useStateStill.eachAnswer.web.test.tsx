import { act, renderHook } from '@testing-library/react';
import type { RenderHookResult } from '@testing-library/react';
import { useStateStill } from '../useStateStill';

// Where it can't animate, an outcome's still follows the animated strip's rules: once each time it's set, and in a chat once each
// answer (a new question forgets the one shown, as useChatStage's memory does), so the same outcome left set for the next answer
// shows again (the PR review: in the still it showed only for the first).
jest.mock('../stills/successLight', () => ({ successLight: 'still:success' }));
jest.mock('../stills/errorLight', () => ({ errorLight: 'still:error' }));
jest.mock('../stills/voiceBottomLight', () => ({ voiceBottomLight: 'still:voice' }));

/** enough microtask turns for a still's import to land */
const settle = async (): Promise<void> => {
  await act(async () => {
    await Array.from({ length: 10 }).reduce<Promise<void>>(
      (turn) => turn.then(() => undefined),
      Promise.resolve(),
    );
  });
};

/** an outcome's still shows for its piece's length (useStateStill's OUTCOME_STILL_MS) */
const OUTCOME_STILL_MS = 3710;

type Props = { isThinking: boolean };
const inChat = (initialProps: Props): RenderHookResult<string | null, Props> =>
  // (as RazorSenseChat has it: an outcome shows once thinking's done)
  renderHook(
    ({ isThinking }: Props) =>
      useStateStill(true, 'light', false, 'success', !isThinking, isThinking),
    { initialProps },
  );

describe('useStateStill: an outcome left set', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('in a chat, shows again for the next answer', async () => {
    const { result, rerender } = inChat({ isThinking: false });
    await settle();
    expect(result.current).toBe('still:success');
    act(() => {
      jest.advanceTimersByTime(OUTCOME_STILL_MS);
    });
    await settle();
    expect(result.current).toBeNull();
    // a new question, its answer: the outcome the page left set shows again
    rerender({ isThinking: true });
    await settle();
    expect(result.current).toBeNull();
    rerender({ isThinking: false });
    await settle();
    expect(result.current).toBe('still:success');
  });

  it('a new question while one shows: it goes at once', async () => {
    const { result, rerender } = inChat({ isThinking: false });
    await settle();
    expect(result.current).toBe('still:success');
    rerender({ isThinking: true });
    await settle();
    expect(result.current).toBeNull();
  });

  it('with no new question, shows once each time it’s set (not again when it can show again)', async () => {
    const { result, rerender } = renderHook(
      ({ canShow }: { canShow: boolean }) =>
        useStateStill(true, 'light', false, 'success', canShow),
      { initialProps: { canShow: true } },
    );
    await settle();
    expect(result.current).toBe('still:success');
    act(() => {
      jest.advanceTimersByTime(OUTCOME_STILL_MS);
    });
    await settle();
    // (listening, then not: it can show again, but it has shown)
    rerender({ canShow: false });
    rerender({ canShow: true });
    await settle();
    expect(result.current).toBeNull();
  });
});
