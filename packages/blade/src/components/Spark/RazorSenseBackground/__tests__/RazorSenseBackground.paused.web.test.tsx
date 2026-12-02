/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { act, waitFor } from '@testing-library/react';
import { RazorSenseBackground } from '../index';
import renderWithTheme from '~utils/testing/renderWithTheme';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

jest.mock('../stills/backgroundLight', () => ({ backgroundLight: 'still:backgroundLight' }));
jest.mock('../stills/backgroundDark', () => ({ backgroundDark: 'still:backgroundDark' }));

// its stage, driven by hand: whether one is run at all (an engine, a GPU context), and its first frame
let mockRuns: any[] = [];
jest.mock('../../RazorSenseEngine', () => ({
  ...jest.requireActual('../../RazorSenseEngine'),
  runFreshStage: jest.fn((options: any) => {
    mockRuns.push(options);
    return () => undefined;
  }),
}));

beforeAll(() => {
  jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1512);
  jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(862);
});
afterAll(() => jest.restoreAllMocks());
beforeEach(() => {
  mockRuns = [];
});

const inTheme = (element: React.ReactElement): React.ReactElement => (
  <BladeProvider themeTokens={bladeTheme} colorScheme="light">
    {element}
  </BladeProvider>
);

const stillIn = (container: HTMLElement): HTMLImageElement | null =>
  container.querySelector<HTMLImageElement>('[data-blade-component="razorsense-background"] img');

describe('<RazorSenseBackground isPaused />', () => {
  it('paused from its mount: its still alone, no engine run (no GPU memory), onLoad once the still shows', async () => {
    const onLoad = jest.fn();
    const { container } = renderWithTheme(<RazorSenseBackground isPaused onLoad={onLoad} />);
    await waitFor(() =>
      expect(stillIn(container)?.getAttribute('src')).toBe('still:backgroundLight'),
    );
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1));
    expect(mockRuns).toHaveLength(0);
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('unpaused: its engine starts, the still stays up till its first frame, and onLoad isn’t called again', async () => {
    const onLoad = jest.fn();
    const { container, rerender } = renderWithTheme(
      <RazorSenseBackground isPaused onLoad={onLoad} />,
    );
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1));
    rerender(inTheme(<RazorSenseBackground isPaused={false} onLoad={onLoad} />));
    await waitFor(() => expect(mockRuns).toHaveLength(1));
    // (no frame yet: the still is still up)
    expect(stillIn(container)).not.toBeNull();
    act(() => {
      mockRuns[0].onDrawn();
    });
    await waitFor(() => expect(stillIn(container)).toBeNull());
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('playing from its mount: its engine at once, no still, onLoad at its first frame', () => {
    const onLoad = jest.fn();
    const { container } = renderWithTheme(<RazorSenseBackground onLoad={onLoad} />);
    expect(mockRuns).toHaveLength(1);
    expect(stillIn(container)).toBeNull();
    act(() => {
      mockRuns[0].onDrawn();
    });
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('paused once it has played: its engine holds the frame it’s on (no still, the same engine)', async () => {
    const { container, rerender } = renderWithTheme(<RazorSenseBackground />);
    act(() => {
      mockRuns[0].onDrawn();
    });
    rerender(inTheme(<RazorSenseBackground isPaused />));
    // (give a still a chance to load, if one were asked for)
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRuns).toHaveLength(1);
    expect(stillIn(container)).toBeNull();
  });
});
