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

const orbIn = (colorScheme: 'light' | 'dark'): any => {
  render(
    <BladeProvider themeTokens={bladeTheme} colorScheme={colorScheme}>
      <RazorSense preset="circleSlideUp" />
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
