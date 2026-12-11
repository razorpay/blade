/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { waitFor } from '@testing-library/react';
import { RazorSense, preloadRazorSenseAssets } from '../index';
import * as legacyUtils from '../utils';
import renderWithTheme from '~utils/testing/renderWithTheme';

// `rippleWave` is drawn as before, with today's glass shader: the shader and video props a screen gives RazorSense reach it, as they
// did (the PR review: documented as applying to `rippleWave`, they reached nothing). Today's renderer is stood in for, its props kept.
const mockGlass: any[] = [];
jest.mock('../RzpGlass', () => ({
  RzpGlass: (props: any) => {
    mockGlass.push(props);
    return null;
  },
}));

beforeEach(() => {
  mockGlass.length = 0;
});
afterEach(() => jest.restoreAllMocks());

describe('<RazorSense preset="rippleWave" /> takes today’s shader and video props, as before', () => {
  it('hands them to today’s renderer; its box, preset, paused and callbacks stay its own', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined); // (it's deprecated: the last test checks the warning)
    const onLoad = jest.fn();
    const { container } = renderWithTheme(
      <RazorSense
        preset="rippleWave"
        width={300}
        height={200}
        className="ripple"
        style={{ zIndex: 2 }}
        assetsPath="https://cdn.example/rzp"
        gradientMapSrc="/my-map.jpg"
        startTime={2}
        endTime={9}
        zoom={3}
        panX={0.2}
        edgeFeather={[0, 0, 0.2, 0]}
        numSegments={30}
        ccGamma={1.4}
        backgroundColor={[1, 1, 1]}
        paused
        onLoad={onLoad}
      />,
    );
    await waitFor(() => expect(mockGlass.length).toBeGreaterThan(0));
    const glass = mockGlass[mockGlass.length - 1];
    expect(glass).toMatchObject({
      preset: 'rippleWave',
      width: '100%',
      height: '100%',
      paused: true,
      onLoad,
      assetsPath: 'https://cdn.example/rzp',
      gradientMapSrc: '/my-map.jpg',
      startTime: 2,
      endTime: 9,
      zoom: 3,
      panX: 0.2,
      edgeFeather: [0, 0, 0.2, 0],
      numSegments: 30,
      ccGamma: 1.4,
      backgroundColor: [1, 1, 1],
    });
    // (its box is RazorSense's own: the glass fills it)
    expect(glass.className).toBeUndefined();
    expect(glass.style).toBeUndefined();
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('ripple');
    expect(root.style.width).toBe('300px');
    expect(root.style.zIndex).toBe('2');
  });

  it('preloads from the screen’s assetsPath, in its color scheme', async () => {
    const legacy = jest.spyOn(legacyUtils, 'preloadLegacyAssets').mockResolvedValue(undefined);
    await preloadRazorSenseAssets('rippleWave', 'https://cdn.example/rzp', 'dark');
    expect(legacy).toHaveBeenCalledWith('rippleWave', 'https://cdn.example/rzp', 'dark');
  });

  it('says in development, once as it mounts, that it’s deprecated, pointing to RayLoader', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    renderWithTheme(<RazorSense preset="rippleWave" />);
    await waitFor(() => expect(mockGlass.length).toBeGreaterThan(0)); // (still drawn as before)
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/preset="rippleWave" is deprecated.*RayLoader/);
  });
});
