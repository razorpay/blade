import React from 'react';
import { waitFor } from '@testing-library/react';
import { RazorSenseBottomWave } from '../RazorSenseBottomWave';
import { RazorSenseChat } from '../RazorSenseChat';
import renderWithTheme from '~utils/testing/renderWithTheme';

// Where it can't animate (jsdom: no WebGL2), its stage is released and its still shows in it. RazorSenseBottomWave on its own lays
// its stage by its CSS top (150 px above the chat input's bottom, at scale 1): releasing it must leave that be. Set to 0px, the
// still sat under the chat input, out of sight (the PR review). RazorSenseChat's stage, cut at rest, goes back to the whole chat.

jest.mock('../stills/bottomWaveLight', () => ({ bottomWaveLight: 'still:bottomWave' }));

const stageOf = (container: HTMLElement): HTMLElement | null =>
  container.querySelector<HTMLElement>(
    '[data-blade-component="razorsense-bottom-wave"] > div > div',
  );

describe('<RazorSenseBottomWave /> on its still', () => {
  it('on its own: its stage keeps its CSS top as it goes to its still', async () => {
    const onError = jest.fn();
    const { container } = renderWithTheme(
      <RazorSenseBottomWave onError={onError}>
        <input aria-label="Ask anything" />
      </RazorSenseBottomWave>,
    );
    await waitFor(() => expect(onError).toHaveBeenCalled());
    await waitFor(() =>
      expect(container.querySelector('img')?.getAttribute('src')).toBe('still:bottomWave'),
    );
    const stage = stageOf(container);
    expect(stage).not.toBeNull();
    expect(stage?.style.top).toBe('calc(100% - 150px)');
  });

  it('inside a RazorSenseChat: the chat draws it, with no stage of its own', async () => {
    const { container } = renderWithTheme(
      <RazorSenseChat>
        <RazorSenseBottomWave>
          <input aria-label="Ask anything" />
        </RazorSenseBottomWave>
      </RazorSenseChat>,
    );
    expect(stageOf(container)).toBeNull();
    // (the chat goes to its still: waited for, so its updates land inside the test, wrapped in act)
    await waitFor(() => expect(container.querySelectorAll('img')).toHaveLength(2));
  });
});
