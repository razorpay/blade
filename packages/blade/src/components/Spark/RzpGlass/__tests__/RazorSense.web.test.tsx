/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { act, waitFor } from '@testing-library/react';
import { RazorSense, preloadRazorSenseAssets } from '../index';
import { pieceFor, tickIn } from '../RazorSense';
import * as legacyUtils from '../utils';
import renderWithTheme from '~utils/testing/renderWithTheme';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

// each still is stood in for by its name, so a test reads which piece draws (jsdom has no WebGL2: each goes to its still)
jest.mock('../../RazorSenseBackground/stills/backgroundLight', () => ({
  backgroundLight: 'still:background',
}));
jest.mock('../../RazorSenseChat/stills/thinkingLight', () => ({ thinkingLight: 'still:thinking' }));
jest.mock('../../RazorSenseChat/stills/bottomWaveLight', () => ({
  bottomWaveLight: 'still:bottomWave',
}));

/** the box every RazorSense here is given (jsdom lays nothing out) */
const sizeBox = (w: number, h: number): void => {
  jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(w);
  jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(h);
};
afterEach(() => jest.restoreAllMocks());
// (rippleWave's module is imported as it mounts: loaded here first, so a cold worker's first load of it isn't inside a test's waitFor)
beforeAll(() => import('../rippleWave'));

const stills = (container: HTMLElement): string[] =>
  Array.from(container.querySelectorAll('img')).map((img) => img.getAttribute('src') ?? '');

describe('<RazorSense /> drawn with RazorSense 2.0', () => {
  it('lays its box out as before: width, height, className, style and ref', async () => {
    sizeBox(1512, 862);
    const ref = React.createRef<HTMLDivElement>();
    const { container } = renderWithTheme(
      <RazorSense ref={ref} width={640} height="50vh" className="hero" style={{ zIndex: 2 }} />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toBe(ref.current);
    expect(root.className).toBe('hero');
    expect(root.style.width).toBe('640px');
    expect(root.style.height).toBe('50vh');
    expect(root.style.zIndex).toBe('2');
    expect(root.getAttribute('aria-hidden')).toBe('true');
    // (its still comes in after it mounts, jsdom having no WebGL2: waited for, so its update lands inside the test, wrapped in act)
    await waitFor(() => expect(stills(container)).toEqual(['still:background']));
  });

  it('default: RazorSenseBackground in its box, with no video or images from the CDN', async () => {
    sizeBox(1512, 862);
    const onError = jest.fn();
    const createElement = jest.spyOn(document, 'createElement');
    const { container } = renderWithTheme(<RazorSense onError={onError} />);
    await waitFor(() => expect(stills(container)).toEqual(['still:background']));
    expect(
      container.querySelector('[data-blade-component="razorsense-background"]'),
    ).not.toBeNull();
    expect(createElement.mock.calls.some(([tag]) => tag === 'video')).toBe(false);
    // (jsdom has no WebGL2: it says so, as before)
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
  });

  it('zoomed: the thinking glow in a thinking band, RazorSenseBackground in a bigger box', async () => {
    sizeBox(800, 250);
    const band = renderWithTheme(<RazorSense preset="zoomed" />);
    await waitFor(() => expect(stills(band.container)).toEqual(['still:thinking']));
    band.unmount();
    jest.restoreAllMocks();
    sizeBox(1200, 800);
    const page = renderWithTheme(<RazorSense preset="zoomed" />);
    await waitFor(() => expect(stills(page.container)).toEqual(['still:background']));
  });

  it('circleSlideUp: the orb alone, with no badge or check of its own; onLoad comes where it can’t play, so the screen’s tick shows', async () => {
    sizeBox(500, 800);
    const onLoad = jest.fn();
    const onError = jest.fn();
    const { container } = renderWithTheme(
      <RazorSense preset="circleSlideUp" onLoad={onLoad} onError={onError} />,
    );
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(container.querySelector('svg')).toBeNull();
    const success = container.querySelector<HTMLElement>(
      '[data-blade-component="razorsense-success"]',
    );
    // its orb's place is the screen's tick: 45 % down a 500 x 800 box, across its middle (an 80 px badge's top-left)
    expect(success?.style.left).toBe('210px');
    expect(success?.style.top).toBe('320px');
  });

  it('bottomWave: the 2.0 bottom wave in its box, with no image from the CDN', async () => {
    sizeBox(1440, 250);
    const createElement = jest.spyOn(document, 'createElement');
    const { container } = renderWithTheme(<RazorSense preset="bottomWave" height="250px" />);
    await waitFor(() => expect(stills(container)).toEqual(['still:bottomWave']));
    expect(createElement.mock.calls.some(([tag]) => tag === 'video')).toBe(false);
  });

  it('rippleWave: drawn as before, from its own module, in the same box', async () => {
    sizeBox(500, 500);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined); // (it's deprecated: RazorSense.rippleWaveProps checks the warning)
    const ref = React.createRef<HTMLDivElement>();
    const { container } = renderWithTheme(
      <RazorSense ref={ref} preset="rippleWave" width={300} className="ripple" />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toBe(ref.current);
    expect(root.className).toBe('ripple');
    expect(root.style.width).toBe('300px');
    // (its module comes in after it mounts: today's renderer draws in the box)
    await waitFor(() => expect(root.firstElementChild).not.toBeNull());
  });

  it("accepts today's shader and video props and ignores them, with no warnings", async () => {
    sizeBox(1512, 862);
    const warn = jest.spyOn(console, 'warn');
    const error = jest.spyOn(console, 'error');
    const { container } = renderWithTheme(
      <RazorSense
        preset="default"
        startTime={2}
        endTime={9}
        zoom={3}
        panX={0.2}
        panY={-0.1}
        gradientMapBlend={0.5}
        gradientMapCanvas={null}
        backgroundColor={[1, 1, 1]}
        numSegments={30}
        ccGamma={1.4}
        edgeFeather={[0, 0, 0.2, 0]}
        paused
      />,
    );
    await waitFor(() => expect(stills(container)).toEqual(['still:background']));
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});

describe('what each preset draws', () => {
  it('picks by preset, and zoomed by its box', () => {
    expect(pieceFor(undefined, 1512, 862)).toBe('background');
    expect(pieceFor('default', 300, 100)).toBe('background');
    expect(pieceFor('zoomed', 800, 250)).toBe('thinking');
    expect(pieceFor('zoomed', 640, 320)).toBe('thinking');
    expect(pieceFor('zoomed', 600, 320)).toBe('background');
    expect(pieceFor('zoomed', 1200, 400)).toBe('background');
    expect(pieceFor('circleSlideUp', 500, 800)).toBe('success');
    expect(pieceFor('bottomWave', 1440, 250)).toBe('wave');
  });

  it("puts circleSlideUp's tick where today's video has it, cover-fitted", () => {
    expect(tickIn(500, 800)).toEqual([250, 360]);
    // (a box as wide as the video: 45 % down it)
    const [x, y] = tickIn(805, 500);
    expect(x).toBeCloseTo(402.5);
    expect(y).toBeCloseTo(225);
  });

  it('preloads the 2.0 engine for its presets, with nothing from the CDN', async () => {
    const legacy = jest.spyOn(legacyUtils, 'preloadLegacyAssets');
    const createElement = jest.spyOn(document, 'createElement');
    await expect(preloadRazorSenseAssets('default')).resolves.toBeUndefined();
    await expect(preloadRazorSenseAssets('zoomed')).resolves.toBeUndefined();
    await expect(preloadRazorSenseAssets('bottomWave')).resolves.toBeUndefined();
    await expect(preloadRazorSenseAssets('circleSlideUp')).resolves.toBeUndefined();
    expect(legacy).not.toHaveBeenCalled();
    expect(createElement.mock.calls.some(([tag]) => tag === 'video' || tag === 'img')).toBe(false);
  });
});

describe('RazorSense in a box that opens later', () => {
  it('a box mounted 0 px tall picks what it draws once it has a size (zoomed: a page, not the thinking band)', async () => {
    // (a ResizeObserver this test calls by hand: jsdom has none)
    let resized: (() => void) | null = null;
    const ownResizeObserver = (window as any).ResizeObserver;
    (window as any).ResizeObserver = class {
      constructor(cb: () => void) {
        resized = cb;
      }
      observe = jest.fn();
      disconnect = jest.fn();
    };
    let size = { w: 1200, h: 0 };
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => size.w);
    jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => size.h);
    const { container } = renderWithTheme(<RazorSense preset="zoomed" />);
    // (collapsed: nothing drawn yet)
    expect(stills(container)).toEqual([]);
    expect(container.querySelector('[data-blade-component="razorsense-background"]')).toBeNull();
    size = { w: 1200, h: 700 };
    act(() => resized?.());
    await waitFor(() => expect(stills(container)).toEqual(['still:background']));
    (window as any).ResizeObserver = ownResizeObserver;
  });

  it('once picked it stays as its box changes (a thinking band grown to a page keeps the glow); a new preset picks again', async () => {
    let resized: (() => void) | null = null;
    const ownResizeObserver = (window as any).ResizeObserver;
    (window as any).ResizeObserver = class {
      constructor(cb: () => void) {
        resized = cb;
      }
      observe = jest.fn();
      disconnect = jest.fn();
    };
    let size = { w: 800, h: 250 };
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => size.w);
    jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => size.h);
    const { container, rerender } = renderWithTheme(<RazorSense preset="zoomed" />);
    await waitFor(() => expect(stills(container)).toEqual(['still:thinking']));
    // (a page's size now: still the thinking glow, picked as it mounted)
    size = { w: 1200, h: 700 };
    act(() => resized?.());
    await waitFor(() => expect(stills(container)).toEqual(['still:thinking']));
    rerender(
      <BladeProvider themeTokens={bladeTheme} colorScheme="light">
        <RazorSense preset="default" />
      </BladeProvider>,
    );
    await waitFor(() => expect(stills(container)).toEqual(['still:background']));
    (window as any).ResizeObserver = ownResizeObserver;
  });
});
