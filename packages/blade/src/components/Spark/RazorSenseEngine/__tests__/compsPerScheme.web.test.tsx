/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-var-requires */
// An instance draws one comp, its color scheme's, so only that one is downloaded: each comp is a module (a chunk) of its own,
// comps/<name><Scheme>.ts. A new color scheme downloads the other then. (The review: every scheme's comps came with every mount.)
import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { BladeProvider, useTheme } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';
import { RazorSenseLoader } from '../../RazorSenseLoader';
import { RazorSenseBackground } from '../../RazorSenseBackground';
import { RazorSenseChatBackground } from '../../RazorSenseChatBackground';
import { RazorSenseThinking } from '../../RazorSenseChat';
import { RazorSenseSuccess } from '../../RazorSenseSuccess';

const mockRuns: any[] = [];
jest.mock('../runFreshStage', () => ({
  runFreshStage: jest.fn((options: any) => {
    mockRuns.push(options);
    return () => undefined;
  }),
}));

// (RazorSense's preload loads the engine too: not wanted here)
jest.mock('../loadFreshEngine', () => ({ loadFreshEngine: () => Promise.resolve(() => null) }));

// each comp module, as it's first loaded
const mockLoaded: string[] = [];
jest.mock('../../RazorSenseLoader/comps/loaderSplashLight', () => {
  mockLoaded.push('loaderSplashLight');
  return jest.requireActual('../../RazorSenseLoader/comps/loaderSplashLight');
});
jest.mock('../../RazorSenseLoader/comps/loaderSplashDark', () => {
  mockLoaded.push('loaderSplashDark');
  return jest.requireActual('../../RazorSenseLoader/comps/loaderSplashDark');
});
jest.mock('../../RazorSenseBackground/comps/backgroundLight', () => {
  mockLoaded.push('backgroundLight');
  return jest.requireActual('../../RazorSenseBackground/comps/backgroundLight');
});
jest.mock('../../RazorSenseBackground/comps/backgroundDark', () => {
  mockLoaded.push('backgroundDark');
  return jest.requireActual('../../RazorSenseBackground/comps/backgroundDark');
});
jest.mock('../../RazorSenseChatBackground/comps/chatBackgroundLight', () => {
  mockLoaded.push('chatBackgroundLight');
  return jest.requireActual('../../RazorSenseChatBackground/comps/chatBackgroundLight');
});
jest.mock('../../RazorSenseChatBackground/comps/chatBackgroundDark', () => {
  mockLoaded.push('chatBackgroundDark');
  return jest.requireActual('../../RazorSenseChatBackground/comps/chatBackgroundDark');
});
jest.mock('../../RazorSenseChat/comps/chatLight', () => {
  mockLoaded.push('chatLight');
  return jest.requireActual('../../RazorSenseChat/comps/chatLight');
});
jest.mock('../../RazorSenseChat/comps/chatDark', () => {
  mockLoaded.push('chatDark');
  return jest.requireActual('../../RazorSenseChat/comps/chatDark');
});
jest.mock('../../RazorSenseSuccess/comps/successLight', () => {
  mockLoaded.push('successLight');
  return jest.requireActual('../../RazorSenseSuccess/comps/successLight');
});
jest.mock('../../RazorSenseSuccess/comps/successDark', () => {
  mockLoaded.push('successDark');
  return jest.requireActual('../../RazorSenseSuccess/comps/successDark');
});

// (BladeProvider takes its colorScheme prop once: a page switches with useTheme's setColorScheme)
let switchScheme: (colorScheme: 'light' | 'dark') => void = () => undefined;
const Switch = ({ children }: { children: React.ReactElement }): React.ReactElement => {
  switchScheme = useTheme().setColorScheme;
  return children;
};
const inDark = (ui: React.ReactElement): React.ReactElement => (
  <BladeProvider themeTokens={bladeTheme} colorScheme="dark">
    <Switch>{ui}</Switch>
  </BladeProvider>
);

/** the doc a run's loaded comps hold (a doc, or a doc with its states' code) */
const docOf = (loaded: any): unknown => (loaded && 'doc' in loaded ? loaded.doc : loaded);

describe('RazorSense 2.0 components: only their color scheme’s comp is downloaded', () => {
  beforeEach(() => {
    mockRuns.length = 0;
    mockLoaded.length = 0;
  });

  it.each([
    ['RazorSenseLoader', 'loaderSplash', <RazorSenseLoader key="c" isLoading />],
    ['RazorSenseBackground', 'background', <RazorSenseBackground key="c" />],
    [
      'RazorSenseChatBackground',
      'chatBackground',
      <RazorSenseChatBackground key="c">
        <textarea aria-label="Ask anything" />
      </RazorSenseChatBackground>,
    ],
    ['RazorSenseThinking', 'chat', <RazorSenseThinking key="c" />],
    ['RazorSenseSuccess', 'success', <RazorSenseSuccess key="c" />],
  ])(
    '%s: its dark comp in dark, then its light one as the scheme turns light',
    async (name, comp, ui) => {
      render(inDark(ui));
      await waitFor(() => expect(mockRuns).toHaveLength(1));
      const dark = await mockRuns[0].loadComps();
      expect(mockLoaded).toEqual([`${comp}Dark`]);
      expect(docOf(dark)).toBe(
        jest.requireActual(
          `../../${name === 'RazorSenseThinking' ? 'RazorSenseChat' : name}/comps/${comp}Dark`,
        )[`${comp}Dark`],
      );

      // a live switch: a new run, which loads the other comp now
      act(() => switchScheme('light'));
      await waitFor(() => expect(mockRuns).toHaveLength(2));
      const light = await mockRuns[1].loadComps();
      expect(mockLoaded).toEqual([`${comp}Dark`, `${comp}Light`]);
      expect(docOf(light)).not.toBe(docOf(dark));
    },
  );
});

describe('preloadRazorSenseAssets: only the color scheme’s comp', () => {
  it.each([
    ['default', 'background'],
    ['bottomWave', 'chat'],
    ['circleSlideUp', 'success'],
  ])('%s, in dark: its dark comp', async (preset, comp) => {
    // (a fresh set of modules: what an earlier test loaded is downloaded again here)
    jest.resetModules();
    mockLoaded.length = 0;
    const { preloadRazorSenseAssets } = require('../../RzpGlass/preload.web');
    await preloadRazorSenseAssets(preset, undefined, 'dark');
    expect(mockLoaded).toEqual([`${comp}Dark`]);
  });
});
