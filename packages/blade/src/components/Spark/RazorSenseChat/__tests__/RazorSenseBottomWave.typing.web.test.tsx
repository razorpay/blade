import React from 'react';
import { RazorSenseBottomWave } from '../RazorSenseBottomWave';
import renderWithTheme from '~utils/testing/renderWithTheme';

// Its wave pulses as the chat input it wraps is typed into. A file picked with ChatInput's upload (or a box ticked beside it) fires
// `input` too, and pulsed it as a keystroke (the PR review): only typing counts.
const mockKeystroke = jest.fn();
jest.mock('../useChatStage', () => ({
  useChatStage: () => ({ keystroke: mockKeystroke, isStill: false, isStillOnly: false }),
}));

describe('<RazorSenseBottomWave /> on its own: its typing pulse', () => {
  it('comes for typing in its chat input, not for a file picked or a box ticked in it', () => {
    const { container } = renderWithTheme(
      <RazorSenseBottomWave>
        <textarea aria-label="Ask anything" />
        <input type="file" aria-label="Upload file" />
        <input type="checkbox" aria-label="Think harder" />
      </RazorSenseBottomWave>,
    );
    const fire = (selector: string): void => {
      container.querySelector(selector)?.dispatchEvent(new Event('input', { bubbles: true }));
    };
    fire('input[type="file"]');
    fire('input[type="checkbox"]');
    expect(mockKeystroke).not.toHaveBeenCalled();
    fire('textarea');
    expect(mockKeystroke).toHaveBeenCalledTimes(1);
  });
});
