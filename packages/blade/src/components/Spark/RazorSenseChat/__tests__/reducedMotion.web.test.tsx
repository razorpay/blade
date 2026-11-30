import React from 'react';
import { waitFor } from '@testing-library/react';
import { RazorSenseChat, RazorSenseThinking, RazorSenseBottomWave } from '../index';
import { RazorSenseChatBackground } from '../../RazorSenseChatBackground';
import { RazorSenseLoader } from '../../RazorSenseLoader';
import renderWithTheme from '~utils/testing/renderWithTheme';
import { bladeTheme } from '~tokens/theme';
import { BladeProvider } from '~components/BladeProvider';

// each still is stood in for by its name, so a test reads which shows
jest.mock('../stills/thinkingLight', () => ({ thinkingLight: 'still:thinking' }));
jest.mock('../stills/bottomWaveLight', () => ({ bottomWaveLight: 'still:bottomWave' }));
// (the loader and the chat background have stills of their own for it: the frame the engine held, the same look)
jest.mock('../../RazorSenseChatBackground/stills/chatBackgroundReducedLight', () => ({
  chatBackgroundReducedLight: 'still:chatBackgroundReduced',
}));
jest.mock('../../RazorSenseLoader/stills/loaderReducedLight', () => ({
  loaderReducedLight: 'still:loaderReduced',
}));

// reduced motion: each shows only its still, with no GPU context (the PR review: the chat drew one still frame on ~171 MB)
let getContext: jest.SpyInstance;
const ownMatchMedia = window.matchMedia;
beforeEach(() => {
  window.matchMedia = (((query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  })) as unknown) as typeof window.matchMedia;
  getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext');
});
afterEach(() => {
  getContext.mockRestore();
  window.matchMedia = ownMatchMedia;
});

const stillsIn = (container: HTMLElement, component: string): string[] =>
  Array.from(
    container.querySelectorAll<HTMLImageElement>(`[data-blade-component="${component}"] img`),
  ).map((img) => img.getAttribute('src') ?? '');

describe('RazorSense 2.0 with reduced motion', () => {
  it('the chat shows its stills, no GPU context made and no error; onLoad once they show', async () => {
    const onLoad = jest.fn();
    const onError = jest.fn();
    const { container } = renderWithTheme(
      <RazorSenseChat onLoad={onLoad} onError={onError}>
        <RazorSenseThinking>Searching your settlements…</RazorSenseThinking>
        <RazorSenseBottomWave>
          <input placeholder="chat" />
        </RazorSenseBottomWave>
      </RazorSenseChat>,
    );
    await waitFor(() =>
      expect(stillsIn(container, 'razorsense-chat')).toEqual([
        'still:thinking',
        'still:bottomWave',
      ]),
    );
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1));
    expect(onError).not.toHaveBeenCalled();
    expect(getContext).not.toHaveBeenCalled();
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('a lone thinking label and bottom wave show their stills, no GPU context made; onLoad once each shows', async () => {
    const onThinkingLoad = jest.fn();
    const onWaveLoad = jest.fn();
    const onError = jest.fn();
    const { container } = renderWithTheme(
      <>
        <RazorSenseThinking onLoad={onThinkingLoad} onError={onError}>
          Thinking
        </RazorSenseThinking>
        <RazorSenseBottomWave onLoad={onWaveLoad} onError={onError}>
          <input placeholder="chat" />
        </RazorSenseBottomWave>
      </>,
    );
    await waitFor(() => {
      expect(stillsIn(container, 'razorsense-thinking')).toEqual(['still:thinking']);
      expect(stillsIn(container, 'razorsense-bottom-wave')).toEqual(['still:bottomWave']);
    });
    await waitFor(() => expect(onThinkingLoad).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onWaveLoad).toHaveBeenCalledTimes(1));
    expect(onError).not.toHaveBeenCalled();
    expect(getContext).not.toHaveBeenCalled();
  });

  it('the chat background shows its still, no GPU context made; in a chat, nothing', async () => {
    const onLoad = jest.fn();
    const onError = jest.fn();
    const { container } = renderWithTheme(
      <RazorSenseChatBackground onLoad={onLoad} onError={onError}>
        <input placeholder="landing" />
      </RazorSenseChatBackground>,
    );
    await waitFor(() =>
      expect(stillsIn(container, 'razorsense-chat-background')).toEqual([
        'still:chatBackgroundReduced',
      ]),
    );
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1));
    expect(onError).not.toHaveBeenCalled();
    expect(getContext).not.toHaveBeenCalled();

    const inChat = renderWithTheme(
      <RazorSenseChat>
        <RazorSenseChatBackground>
          <input placeholder="in a chat" />
        </RazorSenseChatBackground>
      </RazorSenseChat>,
    );
    await waitFor(() =>
      expect(stillsIn(inChat.container, 'razorsense-chat')).toContain('still:bottomWave'),
    );
    expect(stillsIn(inChat.container, 'razorsense-chat-background')).toEqual([]);
  });

  it('the loader shows its still while loading, no GPU context made; the page comes in as soon as it is ready', async () => {
    const onLoad = jest.fn();
    const onError = jest.fn();
    const onComplete = jest.fn();
    const { container, rerender } = renderWithTheme(
      <RazorSenseLoader isLoading onLoad={onLoad} onError={onError} onComplete={onComplete} />,
    );
    await waitFor(() =>
      expect(stillsIn(container, 'razorsense-loader')).toEqual(['still:loaderReduced']),
    );
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1));
    expect(onComplete).not.toHaveBeenCalled();
    rerender(
      <BladeProvider themeTokens={bladeTheme} colorScheme="light">
        <RazorSenseLoader
          isLoading={false}
          onLoad={onLoad}
          onError={onError}
          onComplete={onComplete}
        />
      </BladeProvider>,
    );
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(stillsIn(container, 'razorsense-loader')).toEqual([]);
    expect(onError).not.toHaveBeenCalled();
    expect(getContext).not.toHaveBeenCalled();
  });
});
