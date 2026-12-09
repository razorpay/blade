/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { waitFor } from '@testing-library/react';
import { RazorSense, preloadRazorSenseAssets } from '../index';
import * as legacyUtils from '../utils';
import renderWithTheme from '~utils/testing/renderWithTheme';

// `rippleWave` draws Ray's Dash film (RayLoader's, held), so the shader and video props a screen gives RazorSense, and
// `assetsPath`, are accepted and ignored (named in a warning in development): his director gets only his size, the theme and
// paused, and today's renderer is never drawn. Ray's director stands in (jsdom has no canvas), its arguments kept; today's renderer too, to see it isn't drawn.
const mockMounts: any[] = [];
const mockGlass: any[] = [];
const mockDash = jest.fn(() => Promise.resolve({}));
jest.mock('../../Ray/canDraw', () => ({ canDraw: () => true }));
jest.mock('../../Ray/engine', () => ({ FILMS: { dash: () => mockDash() }, TUNES: {} }));
jest.mock('../../RayLoader/RayLoaderMount', () => ({
  RayLoaderMount: class {
    options: any;
    update = jest.fn();
    dispose = jest.fn();
    constructor(_root: HTMLElement, options: any) {
      this.options = options;
      mockMounts.push(this);
    }
  },
}));
jest.mock('../RzpGlass', () => ({
  RzpGlass: (props: any) => {
    mockGlass.push(props);
    return null;
  },
}));

beforeEach(() => {
  mockMounts.length = 0;
  mockGlass.length = 0;
  mockDash.mockClear();
});
afterEach(() => jest.restoreAllMocks());

describe('<RazorSense preset="rippleWave" /> accepts today’s shader and video props and ignores them', () => {
  it('draws Ray with only his size, the theme and paused; its box, className and style stay its own', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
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
      />,
    );
    await waitFor(() => expect(mockMounts).toHaveLength(1));
    expect(mockMounts[0].options).toEqual({ size: 'medium', colorScheme: 'light', isPaused: true });
    expect(mockGlass).toHaveLength(0); // (today's renderer isn't drawn)
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('ripple');
    expect(root.style.width).toBe('300px');
    expect(root.style.zIndex).toBe('2');
    // (in development, the ones that set nothing named once)
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(
        /so these props set nothing: assetsPath, gradientMapSrc, startTime, endTime, zoom, panX, edgeFeather, numSegments, ccGamma, backgroundColor\.$/,
      ),
    );
  });

  it('preloads Ray’s director and film with the screen’s assetsPath, and nothing from the CDN', async () => {
    const legacy = jest.spyOn(legacyUtils, 'preloadLegacyAssets');
    await expect(
      preloadRazorSenseAssets('rippleWave', 'https://cdn.example/rzp', 'dark'),
    ).resolves.toBeUndefined();
    expect(mockDash).toHaveBeenCalledTimes(1);
    expect(legacy).not.toHaveBeenCalled();
  });
});
