/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { useChatStage } from '../useChatStage';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

// A stage released mid-outcome (its GPU context lost, the device too slow, or a new colour scheme) ends the outcome with it:
// RazorSenseBottomWave grows its stage to an outcome's reach and shrinks it back as the outcome ends, and released it never heard
// that, so its still was laid on a stage up to ~2.6x too tall (the PR review).
let mockRun: any = null;
jest.mock('../../RazorSenseEngine', () => ({
  ...jest.requireActual('../../RazorSenseEngine'),
  runFreshStage: jest.fn((options: any) => {
    mockRun = options;
    return () => undefined;
  }),
}));

describe('useChatStage: its stage released', () => {
  beforeEach(() => {
    mockRun = null;
  });

  it('tells the component its outcome is over (onOutcome(false))', () => {
    const onOutcome = jest.fn();
    const stage = document.createElement('div');
    renderHook(
      () =>
        useChatStage({
          moduleName: 'RazorSenseBottomWave',
          isEnabled: true,
          stageRef: { current: stage },
          isThinking: false,
          getAnchors: () => ({ thinking: [0, 0], input: [0, 0] } as any),
          scale: 1,
          isPaused: false,
          onOutcome,
        }),
      {
        wrapper: ({ children }: { children: React.ReactNode }) => (
          <BladeProvider themeTokens={bladeTheme} colorScheme="light">
            {children}
          </BladeProvider>
        ),
      },
    );
    expect(mockRun).not.toBeNull();
    act(() => {
      mockRun.onRelease();
    });
    expect(onOutcome).toHaveBeenLastCalledWith(false);
  });
});
