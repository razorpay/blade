import React from 'react';
import { RazorSenseSuccess } from '../index';
import renderWithTheme from '~utils/testing/renderWithTheme';

// Its orb's canvas (the whole comp, ~440 x 812 CSS px round the 80 px badge) spills past the component. Its badge box is
// layout-contained, so the spill is drawn but not counted for scrolling (Chrome, Safari): the page no longer grows while the orb
// plays (the PR review: 700 -> 789 px measured with it near the top of a page). Firefox, which counts it, has its canvas cut to
// what the page holds (spillClip: checked in the browser, jsdom lays nothing out).
describe('<RazorSenseSuccess /> and the page around it', () => {
  it('lays its orb’s canvas in a layout-contained badge box, so it doesn’t grow the page', () => {
    const { container } = renderWithTheme(<RazorSenseSuccess label="Payment received" />);
    const root = container.querySelector<HTMLElement>(
      '[data-blade-component="razorsense-success"]',
    );
    const badgeBox = root?.firstElementChild as HTMLElement | null;
    expect(badgeBox?.style.contain).toBe('layout');
    expect(badgeBox?.style.width).toBe('80px');
  });
});
