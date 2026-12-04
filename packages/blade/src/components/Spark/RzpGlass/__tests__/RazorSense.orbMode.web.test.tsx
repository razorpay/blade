/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { render } from '@testing-library/react';
import { RazorSense } from '../index';
import { BladeProvider } from '~components/BladeProvider';
import { bladeTheme } from '~tokens/theme';

// `circleSlideUp`'s orb is the mode's success piece (each mode's is its own pack): its clock and its place are read from the piece
// drawn, not from light's (the PR review). Each mode's piece is stood in for with its own timing and size, and the orb's props kept.
jest.mock('../../RazorSenseSuccess/piece', () => ({
  successPieceLight: { y: [{ t: 0.3 }], moments: { badge: 2.56 }, badge: { size: 80 } },
  successPieceDark: { y: [{ t: 0.5 }], moments: { badge: 3.5 }, badge: { size: 100 } },
}));
const mockOrbs: any[] = [];
jest.mock('../../RazorSenseSuccess/RazorSenseSuccess', () => ({
  RazorSenseSuccessBase: (props: any) => {
    mockOrbs.push(props);
    return null;
  },
}));

beforeEach(() => {
  mockOrbs.length = 0;
  // (a 500 x 800 box, as the GST screen's: jsdom lays nothing out)
  jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(500);
  jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
});
afterEach(() => jest.restoreAllMocks());

const orbIn = (colorScheme: 'light' | 'dark', orbSize?: number): any => {
  render(
    <BladeProvider themeTokens={bladeTheme} colorScheme={colorScheme}>
      <RazorSense preset="circleSlideUp" orbSize={orbSize} />
    </BladeProvider>,
  );
  return mockOrbs[mockOrbs.length - 1];
};

describe('<RazorSense preset="circleSlideUp" />: its orb’s clock and place from the mode’s piece', () => {
  it('light: from its rise’s start, handing over at its badge’s moment 1 s after onLoad; centred on the tick', () => {
    const orb = orbIn('light');
    expect(orb.isOrbOnly).toBe(true);
    expect(orb.clock.from).toBe(0.3);
    expect(orb.clock.speed).toBeCloseTo(2.26, 5);
    // (the tick 45 % down the box, across its middle: an 80 px badge's top-left)
    expect(orb.style.left).toBe('210px');
    expect(orb.style.top).toBe('320px');
  });

  it('dark: its own piece’s rise start, badge moment and size', () => {
    const orb = orbIn('dark');
    expect(orb.clock.from).toBe(0.5);
    expect(orb.clock.speed).toBeCloseTo(3, 5);
    expect(orb.style.left).toBe('200px');
    expect(orb.style.top).toBe('310px');
  });

  it('the same clock object each render (an orb mid-rise isn’t restarted by a new one)', () => {
    const first = orbIn('dark').clock;
    const again = orbIn('dark').clock;
    expect(again).toBe(first);
  });
});

describe('<RazorSense preset="circleSlideUp" />: its orb grows and shrinks with its box, as today’s circle does', () => {
  const orbInBox = (w: number, h: number): any => {
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(w);
    jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(h);
    return orbIn('light');
  };

  it('at its tuned size in the box it was reviewed in (GST’s 500 x 800)', () => {
    expect(orbInBox(500, 800).orbSize).toBe(1);
  });

  it('as today’s video is cover-fitted: smaller in UPI’s 950 x 500, bigger in a 1512 x 862 page', () => {
    // (the video's width over 500 x 800's 1288: 950 / 1288, 1512 / 1288)
    expect(orbInBox(950, 500).orbSize).toBeCloseTo(950 / 1288, 5);
    expect(orbInBox(1512, 862).orbSize).toBeCloseTo(1512 / 1288, 5);
  });

  it('held to orbSize’s range: the Superior plan modal’s 420 x 360 (0.45) at its smallest, a huge box at its biggest', () => {
    expect(orbInBox(420, 360).orbSize).toBe(0.5);
    expect(orbInBox(3000, 2000).orbSize).toBe(1.5);
  });

  it('its place on the tick doesn’t move with its size (its box stays the badge’s 80 px)', () => {
    // (the tick in 950 x 500: across its middle, 45 % down the 950 px wide video, an 80 px badge's top-left)
    const orb = orbInBox(950, 500);
    expect(orb.style.left).toBe('435px');
    expect(parseFloat(orb.style.top)).toBeCloseTo(500 / 2 - 0.05 * (950 / 1.61) - 40, 5);
  });
});

describe('<RazorSense preset="circleSlideUp" orbSize />: the screen sets the orb’s size itself', () => {
  const orbInBox = (w: number, h: number, orbSize?: number): any => {
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(w);
    jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(h);
    return orbIn('light', orbSize);
  };

  it('given, it’s the orb’s size in any box, in place of the box’s', () => {
    // (the Superior plan modal's 420 x 360 would size it 0.5 on its own)
    expect(orbInBox(420, 360, 1.2).orbSize).toBe(1.2);
    expect(orbInBox(1512, 862, 0.7).orbSize).toBe(0.7);
  });

  it('unset, the orb grows and shrinks with its box', () => {
    expect(orbInBox(420, 360).orbSize).toBe(0.5);
    expect(orbInBox(500, 800, undefined).orbSize).toBe(1);
  });

  it('held between 0.4 and 1.5, as RazorSenseSuccess’s orbSize is, with a warning in development', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(orbInBox(500, 800, 3).orbSize).toBe(1.5);
    expect(warn.mock.calls.map(([message]) => String(message)).join()).toContain(
      'orbSize 3 is outside 0.4 to 1.5',
    );
  });
});
