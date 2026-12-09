/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { RazorSenseChatBackground } from '../index';
import renderWithTheme from '~utils/testing/renderWithTheme';

// Its canvas has a pixel budget, as RazorSenseBackground's and RazorSenseBottomWave's have: the comp's area round the chat input
// (1440 x 856 CSS px at scale 1, more for a wider input or a bigger scale) at the device's sharpness was ~3.2 million pixels on a
// 2x screen, up to ~7 at the widest input and scale 1.25 (the PR review). A bigger one draws at a lower sharpness, not more pixels.
const mockRuns: any[] = [];
jest.mock('../../RazorSenseEngine', () => ({
  ...jest.requireActual('../../RazorSenseEngine'),
  runFreshStage: jest.fn((options: any) => {
    mockRuns.push(options);
    return () => undefined;
  }),
}));

describe('<RazorSenseChatBackground />: its canvas', () => {
  it('is mounted with a pixel budget of 2.2 million, as the other big pieces', () => {
    renderWithTheme(
      <RazorSenseChatBackground>
        <textarea aria-label="Ask anything" />
      </RazorSenseChatBackground>,
    );
    expect(mockRuns).toHaveLength(1);
    const mount = jest.fn(() => null);
    const comps = {
      doc: jest.requireActual('../comps/chatBackgroundLight').chatBackgroundLight,
      BackgroundStates: jest.fn(),
    };
    mockRuns[0].start({ mount, reducedMotion: false }, comps);
    expect(mount).toHaveBeenCalledTimes(1);
    expect((mount.mock.calls[0] as any)[0].opts.maxPx).toBe(2.2e6);
  });
});
